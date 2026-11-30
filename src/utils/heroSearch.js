const normalize = (value) => value.toLowerCase().replace(/ё/g, "е").match(/[\p{L}\p{N}]+/gu) || [];

export function matchesHero(name, query) {
  const words = normalize(query);
  if (!words.length) return true;
  const parts = normalize(name || "");
  const compact = words.join("");
  const surname = parts[0] || "";
  const initials = parts.slice(1).map((word) => word[0]).join("");
  return parts.join("").includes(compact)
    || parts.slice(1).concat(surname).join("").startsWith(compact)
    || surname.concat(initials).startsWith(compact)
    || initials.concat(surname).startsWith(compact);
}
