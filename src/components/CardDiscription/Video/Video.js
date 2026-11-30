import "./Video.css";

const source = /^https:\/\/rutube\.ru\/play\/embed\/[a-f0-9]{32}\/?$/;

function Video({ card }) {
  if (!source.test(card.trailerLink || "")) return null;
  return (
    <section className="video">
      <div className="video__conteiner">
        <iframe src={card.trailerLink} className="video__iframe" title={card.name}
          allow="autoplay; fullscreen; picture-in-picture" allowFullScreen />
      </div>
    </section>
  );
}

export default Video;
