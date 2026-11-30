const BASE_URL = (process.env.REACT_APP_API_URL || (
  process.env.NODE_ENV === "development"
    ? window.location.protocol + "//" + window.location.hostname + ":3001"
    : ""
)).replace(/\/$/, "");

export async function getAllCards(signal) {
  if (!BASE_URL) throw new Error("Не задан REACT_APP_API_URL");
  const response = await fetch(BASE_URL + "/cards", { signal });
  if (!response.ok) throw new Error("Не удалось загрузить карточки");
  const cards = await response.json();
  if (!Array.isArray(cards)) throw new Error("Некорректный ответ API");
  return cards;
}
