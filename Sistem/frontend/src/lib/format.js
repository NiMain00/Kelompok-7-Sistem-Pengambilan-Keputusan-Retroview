/** Angka ribuan dengan titik: 6380 -> "6.380". */
export function fint(value) {
  const number = Number(value);
  if (value === null || value === undefined || value === "" || !Number.isFinite(number)) {
    return "—";
  }
  return Math.round(number)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** Desimal dengan koma, tanpa pembulatan liar: fdec(0.8453, 4) -> "0,8453". */
export function fdec(value, digits = 4) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  return number.toFixed(digits).replace(".", ",");
}

/** Format judul MovieLens: kembalikan "Princess Bride, The" -> "The Princess Bride". */
export function formatTitle(title) {
  if (!title) return "";
  const t = String(title).replace(/\s*\(\d{4}\)\s*$/, "").trim();
  const fix = (s) => {
    const m = s.match(/^(.*?),\s*(The|A|An|Le|La|Les|Der|Die|Das|El|Il|L')\s*$/i);
    if (!m) return s;
    const art = m[2];
    const rest = m[1].trim();
    if (art.endsWith("'")) return `${art}${rest}`;
    return `${art.charAt(0).toUpperCase() + art.slice(1).toLowerCase()} ${rest}`;
  };
  const parenMatch = t.match(/^(.*?)\s*(\(.*?\))\s*$/);
  if (parenMatch) {
    return `${fix(parenMatch[1])} (${fix(parenMatch[2].slice(1, -1))})`.trim();
  }
  return fix(t);
}
