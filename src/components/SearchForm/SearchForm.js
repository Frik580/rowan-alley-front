import { useState } from "react";
import "./SearchForm.css";

function SearchForm({ onFindCards, queryCardsListText }) {
  const [name, setName] = useState(queryCardsListText || "");
  return (
    <section className="searchform">
      <form className="searchform__form" onSubmit={(event) => {
        event.preventDefault();
        onFindCards({ name });
      }}>
        <fieldset className="searchform__form-conteiner">
          <input type="search" value={name} onChange={(event) => setName(event.target.value)}
            name="name" className="searchform__form-item" maxLength={100}
            aria-label="Найти Героя" placeholder="Найти Героя" />
          <button className="searchform__form-button" type="submit" aria-label="Поиск" />
        </fieldset>
      </form>
    </section>
  );
}

export default SearchForm;
