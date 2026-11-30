import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import App from "./App";
import { getAllCards } from "../../utils/MainApi";
import { matchesHero } from "../../utils/heroSearch";

jest.mock("../../utils/MainApi");

const hero = {
  _id: "121212121212121212121212",
  name: "Пирожков Борис Григорьевич",
  years: "1917–1942",
  facts: ["Служил лётчиком."],
  award: [{ name: "Орден Ленина" }],
  trailerLink: "https://rutube.ru/play/embed/ced557e60d3e7f100e232f7b85c3e92f",
};

function open(location = "/") {
  return render(<MemoryRouter initialEntries={[location]}><App /></MemoryRouter>);
}

beforeEach(() => getAllCards.mockReset());

test("finds a full name, surname and initials with punctuation and ё", () => {
  expect(matchesHero(hero.name, "пирожков борис григорьевич")).toBe(true);
  expect(matchesHero(hero.name, "Пирожков")).toBe(true);
  expect(matchesHero(hero.name, "Пирожков Б. Г.")).toBe(true);
  expect(matchesHero(hero.name, "Борис Григорьевич Пирожков")).toBe(true);
  expect(matchesHero("Федотов Фёдор Григорьевич", "Федотов Федор")).toBe(true);
  expect(matchesHero(hero.name, "Пирожков А. Г.")).toBe(false);
});

test("shows the loading state before opening a directly linked hero", async () => {
  getAllCards.mockResolvedValue([hero]);
  open("/cards/" + hero._id);
  expect(screen.getByRole("status")).toHaveTextContent("Загрузка карточки");
  expect(await screen.findByRole("heading", { name: hero.name.toUpperCase() })).toBeInTheDocument();
  expect(screen.getByText("Служил лётчиком.")).toBeInTheDocument();
  expect(screen.getByText("Орден Ленина")).toBeInTheDocument();
  expect(screen.getByTitle(hero.name)).toHaveAttribute("src", hero.trailerLink);
  expect(screen.queryByText("Место захоронения:")).not.toBeInTheDocument();
});

test("shows a missing card after loading", async () => {
  getAllCards.mockResolvedValue([]);
  open("/cards/unknown");
  expect(await screen.findByRole("heading", { name: "Карточка не найдена" })).toBeInTheDocument();
});

test("shows an API failure on a direct route", async () => {
  getAllCards.mockRejectedValueOnce(new Error("network")).mockResolvedValueOnce([hero]);
  open("/cards/" + hero._id);
  expect(await screen.findByRole("alert")).toHaveTextContent("Не удалось загрузить карточку");
  expect(screen.queryByText("Карточка не найдена")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Повторить" }));
  expect(await screen.findByRole("heading", { name: hero.name.toUpperCase() })).toBeInTheDocument();
  expect(getAllCards).toHaveBeenCalledTimes(2);
});

test("loads the catalogue again after reopening the page following a network error", async () => {
  getAllCards.mockRejectedValueOnce(new Error("network")).mockResolvedValueOnce([hero]);
  const page = open();
  expect(await screen.findByRole("alert")).toHaveTextContent("Не удалось загрузить карточки");
  expect(screen.queryByText("Ничего не найдено")).not.toBeInTheDocument();
  page.unmount();
  open();
  expect(await screen.findByText(hero.name)).toBeInTheDocument();
  expect(getAllCards).toHaveBeenCalledTimes(2);
});

test("times out a stalled catalogue request and retries only when asked", async () => {
  jest.useFakeTimers();
  try {
    getAllCards.mockImplementationOnce(() => new Promise(() => {})).mockResolvedValueOnce([hero]);
    open();
    const [[signal]] = getAllCards.mock.calls;
    act(() => jest.advanceTimersByTime(15000));
    expect(signal.aborted).toBe(true);
    expect(screen.getByRole("alert")).toHaveTextContent("Не удалось загрузить карточки");
    expect(screen.queryByText("Ничего не найдено")).not.toBeInTheDocument();
    expect(getAllCards).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Повторить" }));
    expect(await screen.findByText(hero.name)).toBeInTheDocument();
    expect(getAllCards).toHaveBeenCalledTimes(2);
  } finally {
    jest.useRealTimers();
  }
});

test("searches the gallery and shows a placeholder for a missing photo", async () => {
  getAllCards.mockResolvedValue([hero]);
  open();
  await screen.findByText(hero.name);
  expect(screen.getByLabelText("Фотография отсутствует")).toBeInTheDocument();
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "Пирожков Б.Г." } });
  fireEvent.click(screen.getByRole("button", { name: "Поиск" }));
  expect(screen.getByText(hero.name)).toBeInTheDocument();
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "несуществующий результат" } });
  fireEvent.click(screen.getByRole("button", { name: "Поиск" }));
  expect(screen.getByText("Ничего не найдено")).toBeInTheDocument();
});

test("hides missing biography fields and an unapproved iframe", async () => {
  getAllCards.mockResolvedValue([{ _id: hero._id, name: hero.name, trailerLink: "https://example.invalid/" }]);
  open("/cards/" + hero._id);
  expect(await screen.findByText("Биография уточняется")).toBeInTheDocument();
  expect(screen.queryByTitle(hero.name)).not.toBeInTheDocument();
  expect(screen.queryByText("Награды")).not.toBeInTheDocument();
});

test("paginates the mobile gallery and recalculates the limit on resize", async () => {
  const initialWidth = window.innerWidth;
  const names = [
    hero.name, "Бабайлов Павел Константинович", "Голев Леонид Дмитриевич",
    "Конёв Пётр Алексеевич", "Кронит Альберт Викторович", "Куфонин Сергей Фёдорович",
    "Полуновский Валерий Фёдорович", "Рудометов Николай Васильевич",
    "Сметанин Михаил Дмитриевич", "Старцев Александр Петрович",
    "Старцев Фёдор Григорьевич", "Федотов Алексей Сергеевич",
  ];
  getAllCards.mockResolvedValue(names.map((name, index) => ({ name, _id: String(index + 1) })));
  window.innerWidth = 400;
  try {
    open();
    await screen.findByText(hero.name);
    const gallery = within(screen.getByRole("heading", { name: "ГАЛЕРЕЯ ГЕРОЕВ" }).parentElement);
    expect(gallery.getAllByRole("listitem")).toHaveLength(6);
    fireEvent.click(await screen.findByRole("button", { name: "Далее" }));
    await waitFor(() => expect(gallery.getAllByRole("listitem")).toHaveLength(9));
    window.innerWidth = 1280;
    fireEvent(window, new Event("resize"));
    expect(gallery.getAllByRole("listitem")).toHaveLength(12);
    await waitFor(() => expect(screen.queryByRole("button", { name: "Далее" })).not.toBeInTheDocument());
  } finally { window.innerWidth = initialWidth; }
});
