import "./Awards.css";

function Awards({ card }) {
  if (!card.award?.length) return null;
  return (
    <section className="awards">
      <h2 className="awards__title">Награды</h2>
      <ul className="awards__list">
        {card.award.map(({ _id, description, name, year }) => (
          <li key={_id || name} className="item">
            {description && <img src={description} className="item__pic" alt={name} />}
            <div className="item__description">
              <p className="item__text">{name}{year ? " (" + year + ")" : ""}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default Awards;
