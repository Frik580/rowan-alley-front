const BASE_URL = process.env.NODE_ENV === "development"
  ? (process.env.REACT_APP_API_URL ||
      window.location.protocol + "//" + window.location.hostname + ":3001").replace(/\/+$/, "")
  : "/api";

export async function getAllCards(signal) {
  const response = await fetch(BASE_URL + "/cards", {
    signal,
    redirect: "error",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error("Не удалось загрузить карточки");
  const contentType = response.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") throw new Error("Некорректный ответ API");
  const cards = await response.json();
  if (!Array.isArray(cards)) throw new Error("Некорректный ответ API");
  return cards;
}
