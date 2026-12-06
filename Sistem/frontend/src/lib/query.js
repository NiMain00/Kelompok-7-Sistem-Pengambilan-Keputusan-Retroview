import { buildQuery } from "./api";

export const DEFAULT_TOP = 10;
export const TOP_CHOICES = [10, 20, 50, 100];
export const MODE_LABEL = {
  any: "Cukup salah satu genre",
  all: "Harus memuat semua genre",
  exact: "Hanya genre terpilih (tanpa tambahan)",
};

export function parseYear(value) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number.parseInt(value, 10);
  return Number.isFinite(number) ? number : null;
}

/** Baca filter dari query string. */
export function readFilters(searchParams) {
  const topRaw = Number.parseInt(searchParams.get("top") ?? "", 10);

  return {
    genres: searchParams.getAll("genre").filter((genre) => genre.trim() !== ""),
    mode: ["all", "exact"].includes(searchParams.get("mode"))
      ? searchParams.get("mode")
      : "any",
    ymin: parseYear(searchParams.get("ymin")),
    ymax: parseYear(searchParams.get("ymax")),
    top: TOP_CHOICES.includes(topRaw) ? topRaw : DEFAULT_TOP,
    ahp: searchParams.get("ahp"),
  };
}

/** Query yang membawa filter; `top` hanya bila diminta. */
export function filterQuery(filters, { withTop = false } = {}) {
  return buildQuery({
    genre: filters.genres,
    mode: filters.mode,
    ymin: filters.ymin,
    ymax: filters.ymax,
    top: withTop ? filters.top : undefined,
    ahp: filters.ahp,
  });
}

export function modeLabel(mode) {
  return MODE_LABEL[mode] ?? MODE_LABEL.any;
}

export function yearLabel({ ymin, ymax }) {
  if (ymin && ymax) return `${ymin}–${ymax}`;
  if (ymin) return `Sejak ${ymin}`;
  if (ymax) return `Sampai ${ymax}`;
  return "Semua tahun";
}
