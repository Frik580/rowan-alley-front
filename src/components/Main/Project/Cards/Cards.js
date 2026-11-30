import { useEffect, useState } from "react";
import "./Cards.css";
import Card from "../Card/Card";
import SearchForm from "../../../SearchForm/SearchForm";
import NextCards from "../../../NextCards/NextCards";
import { WINDOW_SIZE, CARDS_QUANTITY, CARDS_QUANTITY_NEXT } from "../../../../utils/Constants";

function getLimits(width) {
  if (width >= WINDOW_SIZE.HIGH) return [CARDS_QUANTITY.HIGH, CARDS_QUANTITY_NEXT.HIGH];
  if (width >= WINDOW_SIZE.MIDDLE) return [CARDS_QUANTITY.MIDDLE, CARDS_QUANTITY_NEXT.MIDDLE];
  if (width >= WINDOW_SIZE.MIDDLE_2) return [CARDS_QUANTITY.MIDDLE_2, CARDS_QUANTITY_NEXT.MIDDLE_2];
  return [CARDS_QUANTITY.SMALL, CARDS_QUANTITY_NEXT.MIDDLE_2];
}

function Cards({ cardsList, count, status, onRetry, onNextCards, onFindCards, queryCardsListText }) {
  const [width, setWidth] = useState(window.innerWidth);
  const [initial, step] = getLimits(width);
  const limit = initial + count * step;
  const hasNext = limit < cardsList.length;
  useEffect(() => {
    const resize = () => setWidth(window.innerWidth);
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  return (
    <>
      <section className="elements">
        <h2 className="elements__title">ГАЛЕРЕЯ ГЕРОЕВ</h2>
        <SearchForm onFindCards={onFindCards} queryCardsListText={queryCardsListText} />
        {status === "loading" && <p className="elements__message" role="status">Загрузка карточек…</p>}
        {status === "error" && (
          <div className="elements__message">
            <p role="alert">Не удалось загрузить карточки</p>
            <button type="button" className="hover-button" onClick={onRetry}>Повторить</button>
          </div>
        )}
        {status === "ready" && !cardsList.length && <p className="elements__message">Ничего не найдено</p>}
        <ul className="elements__list">
          {cardsList.slice(0, limit).map((card) => <Card key={card._id} card={card} id={card._id} />)}
        </ul>
      </section>
      <NextCards onNextCards={onNextCards} isButtonNext={hasNext} />
    </>
  );
}

export default Cards;
