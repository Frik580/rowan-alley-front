import { useEffect, useState } from "react";
import { Route, Routes } from "react-router";
import "./App.css";
import Header from "../Header/Header";
import Navigation from "../Navigation/Navigation";
import Footer from "../Footer/Footer";
import Main from "../Main/Main";
import CardDiscription from "../CardDiscription/CardDiscription";
import NotFoundPage from "../NotFoundPage/NotFoundPage";
import { getAllCards } from "../../utils/MainApi";
import { matchesHero } from "../../utils/heroSearch";

const CATALOGUE_TIMEOUT_MS = 15000;

function App() {
  const [isNavigationOpen, setIsNavigationOpen] = useState(false);
  const [cards, setCards] = useState([]);
  const [status, setStatus] = useState("loading");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [query, setQuery] = useState("");
  const [count, setCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => {
      controller.abort();
      setStatus("error");
    }, CATALOGUE_TIMEOUT_MS);
    getAllCards(controller.signal).then((result) => {
      if (!controller.signal.aborted) {
        setCards(result);
        setStatus("ready");
      }
    }).catch(() => {
      if (!controller.signal.aborted) setStatus("error");
    }).finally(() => {
      clearTimeout(timeout);
    });
    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [loadAttempt]);

  const retryLoad = () => {
    setStatus("loading");
    setLoadAttempt((attempt) => attempt + 1);
  };

  return (
    <div className="root">
      <Header onOpenNavigation={() => setIsNavigationOpen((open) => !open)} isNavigationOpen={isNavigationOpen} />
      {isNavigationOpen && <div className="root__navigation"><Navigation /></div>}
      <Routes>
        <Route path="/" element={
          <Main cardsList={cards.filter((card) => matchesHero(card.name, query))}
            status={status} count={count} onRetry={retryLoad}
            queryCardsListText={query}
            onFindCards={({ name }) => { setQuery(name); setCount(0); }}
            onNextCards={() => setCount((page) => page + 1)} />
        } />
        <Route path="cards/:id" element={<CardDiscription cards={cards} status={status} onRetry={retryLoad} />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <Footer />
    </div>
  );
}

export default App;
