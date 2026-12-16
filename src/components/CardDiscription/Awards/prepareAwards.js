// Presentation-only preparation of a hero's awards: the honorary title and the
// «Золотая Звезда» medal of the same awarding become one item, and Gold Star
// items go first. The catalogue records themselves are never changed.

function normalizeName(name) {
  return String(name ?? "")
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[«»"“”„'‘’]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const COUNTRIES = {
  "советского союза": "ussr",
  "ссср": "ussr",
  "российской федерации": "rf",
  "рф": "rf",
  "россии": "rf",
};
const COUNTRY = "(советского союза|ссср|российской федерации|рф|россии)";
const TITLE = new RegExp(`^(?:звание )?(дважды |трижды |четырежды )?геро[йя] ${COUNTRY}$`);
const MEDAL = new RegExp(`^(?:медаль )?золотая звезда(?: героя ${COUNTRY})?$`);

function classify(award, index) {
  const name = normalizeName(award.name);
  const year = String(award.year ?? "").trim();
  const title = name.match(TITLE);
  if (title) {
    // «Дважды Герой …» covers several medals at once, so it is never paired with one.
    return { award, index, year, kind: title[1] ? "multiple" : "title", country: COUNTRIES[title[2]] };
  }
  const medal = name.match(MEDAL);
  if (medal) return { award, index, year, kind: "medal", country: medal[1] ? COUNTRIES[medal[1]] : null };
  return { award, index, year, kind: "other" };
}

// Returns [title, medal] pairs only where the match cannot be read another way.
function matchPairs(titles, medals) {
  if (!titles.length || !medals.length) return [];
  if (titles.length === 1 && medals.length === 1) {
    const [title] = titles;
    const [medal] = medals;
    return !title.year || !medal.year || title.year === medal.year ? [[title, medal]] : [];
  }
  const all = [...titles, ...medals];
  if (titles.length === medals.length && all.every((item) => !item.year)) {
    // Undated repeated awards are interchangeable as long as the pictures agree.
    const same = (items) => items.every((item) => item.award.description === items[0].award.description);
    return same(titles) && same(medals) ? titles.map((title, i) => [title, medals[i]]) : [];
  }
  const pairs = [];
  for (const title of titles) {
    if (!title.year) continue;
    const sameYearTitles = titles.filter((item) => item.year === title.year);
    const sameYearMedals = medals.filter((item) => item.year === title.year);
    if (sameYearTitles.length === 1 && sameYearMedals.length === 1) pairs.push([title, sameYearMedals[0]]);
  }
  return pairs;
}

function chronological(items) {
  // Without a year on every item the order is unknown, so the source order stays.
  if (!items.every((item) => /^\d{4}$/.test(item.year))) return items;
  return [...items].sort((a, b) => a.year - b.year || a.index - b.index);
}

export function prepareAwards(awards = []) {
  const items = awards.map(classify);
  const countries = new Set(items.filter((i) => i.kind === "title" || i.kind === "multiple").map((i) => i.country));
  // A medal that does not name its country can only belong to the sole country present.
  const soleCountry = countries.size === 1 ? [...countries][0] : null;

  const merged = new Map();
  const absorbed = new Set();
  for (const country of countries) {
    if (items.some((i) => i.kind === "multiple" && i.country === country)) continue;
    const titles = items.filter((i) => i.kind === "title" && i.country === country);
    const medals = items.filter((i) => i.kind === "medal" && (i.country ?? soleCountry) === country);
    const unassigned = countries.size > 1 && items.some((i) => i.kind === "medal" && !i.country);
    if (unassigned) continue;
    for (const [title, medal] of matchPairs(titles, medals)) {
      merged.set(title, medal);
      absorbed.add(medal);
    }
  }

  const stars = [];
  const textTitles = [];
  const others = [];
  for (const item of items) {
    if (absorbed.has(item)) continue;
    if (item.kind === "other") {
      others.push({ ...item, view: item.award });
    } else if (merged.has(item)) {
      const medal = merged.get(item);
      const year = item.year || medal.year;
      stars.push({
        ...item,
        year,
        index: Math.min(item.index, medal.index),
        view: {
          ...item.award,
          ...(year && { year }),
          description: medal.award.description || item.award.description,
        },
      });
    } else if (item.kind === "medal" || item.award.description) {
      stars.push({ ...item, view: item.award });
    } else {
      textTitles.push({ ...item, view: item.award });
    }
  }

  const bySource = (a, b) => a.index - b.index;
  return [
    ...chronological(stars.sort(bySource)),
    ...chronological(textTitles),
    ...others,
  ].map((item) => item.view);
}
