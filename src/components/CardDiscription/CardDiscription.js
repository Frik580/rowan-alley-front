import "./CardDiscription.css";
import { Link, useParams } from "react-router";
import Video from "./Video/Video";
import About from "./About/About";
import Awards from "./Awards/Awards";

function CardDiscription({ cards, status, onRetry }) {
  const { id } = useParams();
  const card = cards.find((item) => item._id === id);
  return (
    <section className="discription">
      {status === "loading" && <p role="status">Загрузка карточки…</p>}
      {status === "error" && (
        <div>
          <p role="alert">Не удалось загрузить карточку</p>
          <button type="button" className="hover-button" onClick={onRetry}>Повторить</button>
        </div>
      )}
      {status === "ready" && !card && <h2 className="discription__title">Карточка не найдена</h2>}
      {card && <>
        <h2 className="discription__title">{card.name.toUpperCase()}</h2>
        <Video card={card} />
        <About card={card} />
        <Awards card={card} />
      </>}
      <Link to="/" className="discription__button hover-button">Назад</Link>
      <div className="discription__image_num_1" />
      <div className="discription__image_num_2" />
      <div className="discription__image_num_3" />
    </section>
  );
}

export default CardDiscription;
