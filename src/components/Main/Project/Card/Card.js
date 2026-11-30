import { useState } from "react";
import { Link } from "react-router";
import "./Card.css";

function Card({ card, id }) {
  const [broken, setBroken] = useState(null);
  return (
    <Link to={"/cards/" + id} className="link">
      <li className="element">
        {card.image && broken !== card.image
          ? <img src={card.image} className="element__pic" alt={card.name} onError={() => setBroken(card.image)} />
          : <div className="element__pic" aria-label="Фотография отсутствует" />}
        <p className="element__title">{card.name}</p>
      </li>
    </Link>
  );
}

export default Card;
