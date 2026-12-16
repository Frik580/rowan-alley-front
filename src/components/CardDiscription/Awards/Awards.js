import { useEffect, useRef, useState } from "react";
import { prepareAwards } from "./prepareAwards";
import "./Awards.css";

export function awardLabel({ name, year }) {
  return year ? name + " (" + year + ")" : name;
}

// An award or honorary title is shown as its picture with a caption revealed on
// hover, tap or keyboard focus. Without a usable picture (none in the catalogue,
// or the file fails to load) the caption itself becomes the card and stays visible.
function AwardItem({ award }) {
  const { description, name } = award;
  const [broken, setBroken] = useState(false);
  const image = useRef(null);
  const label = awardLabel(award);

  useEffect(() => {
    // The error may already have happened before React attached the handler.
    const img = image.current;
    if (img && img.complete && img.naturalWidth === 0 && img.currentSrc) setBroken(true);
  }, []);

  if (!description || broken) {
    return (
      <li className="item item_type_text">
        <div className="item__description item__description_static">
          <p className="item__text">{label}</p>
        </div>
      </li>
    );
  }

  return (
    <li className="item" tabIndex={0}>
      <img ref={image} src={description} className="item__pic" alt={name} onError={() => setBroken(true)} />
      <div className="item__description">
        <p className="item__text">{label}</p>
      </div>
    </li>
  );
}

function Awards({ card }) {
  if (!card.award?.length) return null;
  return (
    <section className="awards">
      <h2 className="awards__title">Награды</h2>
      <ul className="awards__list">
        {prepareAwards(card.award).map((award, index) => (
          <AwardItem key={(award._id || award.name + index) + (award.description || "")} award={award} />
        ))}
      </ul>
    </section>
  );
}

export default Awards;
