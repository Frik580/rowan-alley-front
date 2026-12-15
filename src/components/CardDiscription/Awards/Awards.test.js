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

test("keeps order and kinds of several awards", () => {
  show([medal, title, order, plain]);
  expect(items().map((item) => item.textContent)).toEqual([
    "Медаль «За отвагу» (1943)",
    "Герой Советского Союза (1945)",
    "Орден Ленина",
    "Орден Славы III степени",
  ]);
  expect(items().map((item) => item.classList.contains("item_type_text"))).toEqual([false, true, false, true]);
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
  const [first, second, third] = items();
  userEvent.tab();
  expect(first).toHaveFocus();
  userEvent.tab();
  expect(third).toHaveFocus();
  expect(second).not.toHaveAttribute("tabindex");
  expect(css).toMatch(/\.item:focus-visible \.item__description\s*{[^}]*visibility: visible/);
});
