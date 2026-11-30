import "./About.css";

function About({ card }) {
  const properties = [
    ["Годы жизни", card.years], ["Место рождения", card.birthPlace],
    ["Место службы", card.dutyStation], ["Место захоронения", card.burialPlace],
    ["Воинское звание", card.rank],
  ].filter(([, value]) => value);
  const facts = (card.facts || []).filter(Boolean);
  return (
    <section className="about">
      {properties.map(([label, value]) => <p key={label} className="about__text"><strong>{label}:</strong> {value}</p>)}
      {facts.map((fact) => <p key={fact} className="about__text about__text_paragraph">{fact}</p>)}
      {!properties.length && !facts.length && <p className="about__text">Биография уточняется</p>}
    </section>
  );
}

export default About;
