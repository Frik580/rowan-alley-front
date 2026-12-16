import fs from "node:fs";
import path from "node:path";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Awards from "./Awards";

// Jest replaces CSS imports, so the real stylesheet is attached to check the cascade.
const css = fs.readFileSync(path.join(__dirname, "Awards.css"), "utf8");
let style;
beforeEach(() => {
  style = document.createElement("style");
  style.textContent = css;
  document.head.append(style);
});
afterEach(() => style.remove());

const medal = { _id: "a1", name: "Медаль «За отвагу»", description: "/media/awards/za-otvagu.png", year: "1943" };
const order = { _id: "a2", name: "Орден Ленина", description: "/media/awards/orden-lenina.png" };
const title = { _id: "a3", name: "Герой Советского Союза", year: "1945" };
const plain = { _id: "a4", name: "Орден Славы III степени" };
const long = {
  _id: "a5",
  name: "Медаль «За боевые заслуги» и знак «Отличный снайпер» с последующим представлением к ордену Отечественной войны I степени",
  year: "1944",
};

function show(award) {
  return render(<Awards card={{ award }} />);
}
const items = () => screen.getAllByRole("listitem");
// The wrapper, not the text, carries the visibility rule under test.
// eslint-disable-next-line testing-library/no-node-access
const caption = (item) => item.querySelector(".item__description");

test("renders nothing without awards", () => {
  const { container } = show([]);
  expect(container).toBeEmptyDOMElement();
});

test("keeps the picture of an award with an image and reveals its caption only on demand", () => {
  show([medal]);
  const [item] = items();
  expect(within(item).getByRole("img", { name: medal.name })).toHaveAttribute("src", medal.description);
  expect(within(item).getByText("Медаль «За отвагу» (1943)")).toBeInTheDocument();
  expect(item).not.toHaveClass("item_type_text");
  expect(getComputedStyle(caption(item)).visibility).toBe("hidden");
});

test("shows the name of an award without an image directly in the card", () => {
  show([plain]);
  const [item] = items();
  expect(within(item).queryByRole("img")).not.toBeInTheDocument();
  expect(item).toHaveClass("item_type_text");
  expect(caption(item)).toHaveClass("item__description_static");
  expect(getComputedStyle(caption(item)).visibility).toBe("visible");
  expect(getComputedStyle(caption(item)).position).toBe("static");
  expect(within(item).getByText("Орден Славы III степени")).toBeVisible();
});

test("shows an honorary title without an image with its year and no empty cell", () => {
  show([title]);
  const [item] = items();
  expect(within(item).getByText("Герой Советского Союза (1945)")).toBeVisible();
  expect(item.textContent.trim()).not.toBe("");
  expect(within(item).queryByRole("img")).not.toBeInTheDocument();
});

test("falls back to the visible caption when the image cannot be loaded", () => {
  show([order]);
  const img = screen.getByRole("img", { name: order.name });
  fireEvent.error(img);
  const [item] = items();
  expect(screen.queryByRole("img")).not.toBeInTheDocument();
  expect(item).toHaveClass("item_type_text");
  expect(within(item).getByText("Орден Ленина")).toBeVisible();
});

test("lets a long name wrap inside a card that can grow", () => {
  show([long]);
  const [item] = items();
  const text = within(item).getByText(long.name + " (1944)");
  expect(text).toBeVisible();
  expect(getComputedStyle(text).overflowWrap).toBe("break-word");
  expect(getComputedStyle(item).height).toBe("auto");
  expect(getComputedStyle(item).minHeight).toBe("100px");
});

test("puts the honorary title first and keeps order and kinds of the other awards", () => {
  show([medal, title, order, plain]);
  expect(items().map((item) => item.textContent)).toEqual([
    "Герой Советского Союза (1945)",
    "Медаль «За отвагу» (1943)",
    "Орден Ленина",
    "Орден Славы III степени",
  ]);
  expect(items().map((item) => item.classList.contains("item_type_text"))).toEqual([true, false, false, true]);
  expect(screen.getAllByRole("img").map((img) => img.getAttribute("src"))).toEqual([medal.description, order.description]);
});

test("does not rely on hover or tap on a mobile width", () => {
  window.innerWidth = 412;
  window.dispatchEvent(new Event("resize"));
  show([title, medal]);
  const [text] = items();
  expect(getComputedStyle(caption(text)).visibility).toBe("visible");
  expect(getComputedStyle(caption(text)).opacity).toBe("1");
  expect(css).toMatch(/\.item:hover \.item__description_static\s*{[^}]*transform: none/);
});

test("reaches award pictures from the keyboard and reveals their captions on focus", () => {
  show([medal, title, order]);
  // The title without a picture is shown first and is not a tab stop.
  const [second, first, third] = items();
  userEvent.tab();
  expect(first).toHaveFocus();
  userEvent.tab();
  expect(third).toHaveFocus();
  expect(second).not.toHaveAttribute("tabindex");
  expect(css).toMatch(/\.item:focus-visible \.item__description\s*{[^}]*visibility: visible/);
});

describe("Gold Star awards", () => {
  const STAR = "/media/awards/ussr-gold-star.png";
  const RF_STAR = "/media/awards/rf-gold-star.png";
  let seq = 0;
  const rec = (name, year, description) => ({
    _id: "g" + ++seq,
    name,
    ...(year && { year }),
    ...(description && { description }),
  });
  const hero = (year, description) => rec("Герой Советского Союза", year, description);
  const heroRf = (year, description) => rec("Герой Российской Федерации", year, description);
  const star = (year) => rec("Медаль «Золотая Звезда»", year, STAR);
  const rfStar = (year) => rec("Медаль «Золотая Звезда» Героя Российской Федерации", year, RF_STAR);
  const lenin = rec("Орден Ленина", "1943", "/media/awards/lenin.png");
  const banner = rec("Орден Красного Знамени", "1942", "/media/awards/banner.png");
  const courage = rec("Медаль «За отвагу»");
  const labels = () => items().map((item) => item.textContent);
  const sources = () => screen.queryAllByRole("img").map((img) => img.getAttribute("src"));

  test("01 merges the Soviet title and its medal into one card", () => {
    show([hero("1944"), lenin, star("1944")]);
    expect(labels()).toEqual(["Герой Советского Союза (1944)", "Орден Ленина (1943)"]);
    expect(sources()).toEqual([STAR, lenin.description]);
  });

  test("02 merges the Russian title and its medal into one card", () => {
    show([heroRf("1996"), banner, rfStar("1996")]);
    expect(labels()).toEqual(["Герой Российской Федерации (1996)", "Орден Красного Знамени (1942)"]);
    expect(sources()).toEqual([RF_STAR, banner.description]);
  });

  test("03 puts a title without any medal picture first, as text", () => {
    show([lenin, banner, hero("1945")]);
    expect(labels()).toEqual(["Герой Советского Союза (1945)", "Орден Ленина (1943)", "Орден Красного Знамени (1942)"]);
    expect(items()[0]).toHaveClass("item_type_text");
  });

  test("04 puts a medal without a title record first", () => {
    show([lenin, star("1943")]);
    expect(labels()).toEqual(["Медаль «Золотая Звезда» (1943)", "Орден Ленина (1943)"]);
  });

  test("05 moves a medal from the middle of the list to the front", () => {
    show([lenin, star(), banner]);
    expect(sources()).toEqual([STAR, lenin.description, banner.description]);
  });

  test("06 moves a title carrying the medal picture from the end to the front", () => {
    show([lenin, banner, hero("1944", STAR)]);
    expect(labels()[0]).toBe("Герой Советского Союза (1944)");
    expect(sources()).toEqual([STAR, lenin.description, banner.description]);
  });

  test("07 keeps every one of several Gold Stars, all before other awards", () => {
    show([lenin, star("1943"), banner, star("1944"), star("1945")]);
    expect(labels()).toEqual([
      "Медаль «Золотая Звезда» (1943)", "Медаль «Золотая Звезда» (1944)", "Медаль «Золотая Звезда» (1945)",
      "Орден Ленина (1943)", "Орден Красного Знамени (1942)",
    ]);
  });

  test("08 pairs repeated awards by year and orders them chronologically", () => {
    show([hero("1945"), lenin, star("1944"), hero("1944"), star("1945")]);
    expect(labels()).toEqual(["Герой Советского Союза (1944)", "Герой Советского Союза (1945)", "Орден Ленина (1943)"]);
    expect(sources()).toEqual([STAR, STAR, lenin.description]);
  });

  test("09a merges a single undated title and a single undated medal", () => {
    show([hero(), lenin, star()]);
    expect(labels()).toEqual(["Герой Советского Союза", "Орден Ленина (1943)"]);
  });

  test("09b keeps the year of the title when only the medal is undated", () => {
    show([hero("1945"), lenin, star()]);
    expect(labels()).toEqual(["Герой Советского Союза (1945)", "Орден Ленина (1943)"]);
  });

  test("09c merges two undated titles with two undated medals into two cards", () => {
    show([hero(), hero(), star(), star(), lenin]);
    expect(labels()).toEqual(["Герой Советского Союза", "Герой Советского Союза", "Орден Ленина (1943)"]);
    expect(sources()).toEqual([STAR, STAR, lenin.description]);
  });

  test("09d keeps the source order of repeated awards when a date is missing", () => {
    show([lenin, star("1945"), star(), star("1943")]);
    expect(labels()).toEqual([
      "Медаль «Золотая Звезда» (1945)", "Медаль «Золотая Звезда»", "Медаль «Золотая Звезда» (1943)", "Орден Ленина (1943)",
    ]);
  });

  test("10 does not merge a title and a medal with different years", () => {
    show([hero("1944"), lenin, star("1945")]);
    expect(labels()).toEqual(["Медаль «Золотая Звезда» (1945)", "Герой Советского Союза (1944)", "Орден Ленина (1943)"]);
  });

  test("11a does not guess between two titles and one medal", () => {
    show([hero(), lenin, hero(), star()]);
    expect(labels()).toEqual([
      "Медаль «Золотая Звезда»", "Герой Советского Союза", "Герой Советского Союза", "Орден Ленина (1943)",
    ]);
  });

  test("11b does not merge a combined «Дважды Герой» title with a single medal", () => {
    show([rec("Дважды Герой Советского Союза"), lenin, star()]);
    expect(labels()).toEqual(["Медаль «Золотая Звезда»", "Дважды Герой Советского Союза", "Орден Ленина (1943)"]);
  });

  test("11c does not assign an unqualified medal when both countries are present", () => {
    show([hero("1945"), heroRf(), lenin, star()]);
    expect(items()).toHaveLength(4);
    expect(labels()[3]).toBe("Орден Ленина (1943)");
  });

  test("12 keeps Soviet and Russian awards apart", () => {
    show([heroRf("1996"), lenin, hero("1945"), rfStar("1996"), rec("Медаль «Золотая Звезда» Героя Советского Союза", "1945", STAR)]);
    expect(labels()).toEqual(["Герой Советского Союза (1945)", "Герой Российской Федерации (1996)", "Орден Ленина (1943)"]);
    expect(sources()).toEqual([STAR, RF_STAR, lenin.description]);
  });

  test("13 leaves the Order of Lenin as its own award", () => {
    show([hero("1943"), lenin, star("1943")]);
    expect(screen.getByRole("img", { name: "Орден Ленина" })).toHaveAttribute("src", lenin.description);
    expect(items()).toHaveLength(2);
  });

  test("14 keeps the relative order of all other awards, duplicates included", () => {
    show([banner, courage, hero("1943"), lenin, { ...banner, _id: "again" }, star("1943")]);
    expect(labels().slice(1)).toEqual([
      "Орден Красного Знамени (1942)", "Медаль «За отвагу»", "Орден Ленина (1943)", "Орден Красного Знамени (1942)",
    ]);
  });

  test("15 changes nothing without high awards, and «Красная Звезда» is not a Gold Star", () => {
    show([lenin, courage, rec("Орден Красной Звезды", "1941"), rec("Орден «Звезда Венгерской Народной республики»"), banner]);
    expect(labels()).toEqual([
      "Орден Ленина (1943)", "Медаль «За отвагу»", "Орден Красной Звезды (1941)",
      "Орден «Звезда Венгерской Народной республики»", "Орден Красного Знамени (1942)",
    ]);
  });

  test.each([
    ["  герой   советского союза ", 'Медаль "Золотая звезда"'],
    ["Звание Героя Советского Союза", "Золотая Звезда"],
    ["Герой СССР", "медаль “Золотая Звезда” Героя СССР"],
    ["Герой России", "Медаль «Золотая Звезда» Героя РФ"],
    ["Герой Российской Федерации", "МЕДАЛЬ «ЗОЛОТАЯ ЗВЕЗДА»"],
  ])("recognises the spelling %j + %j", (title, medal) => {
    show([lenin, rec(title, "1944"), rec(medal, "1944", STAR)]);
    expect(items()).toHaveLength(2);
    expect(sources()).toEqual([STAR, lenin.description]);
  });

  test("16 shows the title as text, still first, when the merged picture fails to load", () => {
    show([lenin, hero("1944"), star("1944")]);
    fireEvent.error(screen.getAllByRole("img")[0]);
    expect(labels()).toEqual(["Герой Советского Союза (1944)", "Орден Ленина (1943)"]);
    expect(items()[0]).toHaveClass("item_type_text");
    expect(within(items()[0]).getByText("Герой Советского Союза (1944)")).toBeVisible();
  });

  test("17 makes the merged card the first keyboard stop, with no extra stop for the duplicate", () => {
    show([lenin, hero("1944"), banner, star("1944")]);
    userEvent.tab();
    expect(items()[0]).toHaveFocus();
    expect(items()[0]).toHaveTextContent("Герой Советского Союза (1944)");
    userEvent.tab();
    expect(items()[1]).toHaveTextContent("Орден Ленина (1943)");
    userEvent.tab();
    expect(items()[2]).toHaveFocus();
    expect(items()).toHaveLength(3);
  });

  test("18 does not mutate the source array or its records", () => {
    const award = [lenin, hero("1945"), banner, star()];
    const snapshot = JSON.parse(JSON.stringify(award));
    const refs = [...award];
    show(award);
    expect(award).toEqual(snapshot);
    award.forEach((record, i) => expect(record).toBe(refs[i]));
  });
});
