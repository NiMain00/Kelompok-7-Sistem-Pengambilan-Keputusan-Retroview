/**
 * Inti perhitungan TOPSIS & penyaring preferensi film (Retroview).
 * Dijalankan murni di browser (client-side).
 */

import {
  DEFAULT_AHP,
  DEFAULT_AHP_VALUES,
  DEFAULT_WEIGHTS,
  computeAHP,
  parseAHPParam,
  weightLevel,
} from "./ahp.js";

export const CRITERIA = ["c1", "c2", "c3", "c4"];
export const CRITERIA_CODES = ["C1", "C2", "C3", "C4"];
export const WEIGHTS = DEFAULT_WEIGHTS;

export const CRITERIA_NAME = {
  C1: "Kualitas prediktif",
  C2: "Konsistensi penilaian",
  C3: "Apresiasi historis",
  C4: "Keterlibatan tag",
};

export const CRITERIA_DESC = {
  C1: "Predicted priority score out-of-fold dari model Random Forest (23 fitur residual).",
  C2: "1 / (1 + simpangan baku rating historis). Konsistensi/polarisasi persepsi penonton.",
  C3: "Proporsi rating historis >= 4.0 sebelum 1 Januari 2015.",
  C4: "log1p(jumlah tag historis sebelum cutoff 2015). Keterlibatan metadata penonton.",
};

export const TOP_CHOICES = [10, 20, 50, 100];
export const DEFAULT_TOP = 20;

function buildWeightRows(weights) {
  return CRITERIA_CODES.map((code, idx) => ({
    code,
    name: CRITERIA_NAME[code],
    level: weightLevel(weights[idx]),
    desc: CRITERIA_DESC[code],
    value: Number(weights[idx].toFixed(6)),
    pct: Math.round(weights[idx] * 100),
  }));
}

function resolveAHP(raw) {
  const parsed = parseAHPParam(raw);
  if (parsed) {
    const ahp = computeAHP(parsed);
    return { ahp, source: "ahp", weights: ahp.weights };
  }
  return { ahp: DEFAULT_AHP, source: "default", weights: DEFAULT_WEIGHTS };
}

function ahpPayload(ahp) {
  return {
    values: ahp.values,
    cr: Number(ahp.cr.toFixed(6)),
    ci: Number(ahp.ci.toFixed(6)),
    lambda_max: Number(ahp.lambdaMax.toFixed(6)),
    ri: ahp.ri,
    consistent: ahp.consistent,
    is_default: ahp.isDefault,
  };
}

export const WEIGHT_ROWS = buildWeightRows(DEFAULT_WEIGHTS);

let MOVIES = [];
let MOVIES_MAP = new Map();
let GENRES = [];
let GENRE_COUNTS = {};
let YEAR_MIN = 1900;
let YEAR_MAX = 2026;
let N_TOTAL = 0;

export function initData(records) {
  MOVIES = records || [];
  MOVIES_MAP.clear();
  N_TOTAL = MOVIES.length;

  const genreSet = new Set();
  const counts = {};
  let ymin = Infinity;
  let ymax = -Infinity;

  for (const m of MOVIES) {
    MOVIES_MAP.set(m.id, m);
    if (m.year != null && !isNaN(m.year)) {
      if (m.year < ymin) ymin = m.year;
      if (m.year > ymax) ymax = m.year;
    }
    if (Array.isArray(m.genres)) {
      for (const g of m.genres) {
        genreSet.add(g);
        counts[g] = (counts[g] || 0) + 1;
      }
    }
  }

  GENRES = Array.from(genreSet).sort();
  GENRE_COUNTS = counts;
  YEAR_MIN = ymin === Infinity ? 1900 : ymin;
  YEAR_MAX = ymax === -Infinity ? 2026 : ymax;
}

export function isInitialized() {
  return MOVIES.length > 0;
}

export function getMeta() {
  return {
    n_total: N_TOTAL,
    n_genres: GENRES.length,
    year_min: YEAR_MIN,
    year_max: YEAR_MAX,
    genres: GENRES.map((g) => ({ name: g, count: GENRE_COUNTS[g] || 0 })),
    weights: buildWeightRows(DEFAULT_WEIGHTS),
    ahp: {
      values: DEFAULT_AHP_VALUES,
      ...ahpPayload(DEFAULT_AHP),
    },
    top_choices: TOP_CHOICES,
  };
}

function normalizeGenres(genre) {
  if (!genre) return [];
  const arr = Array.isArray(genre) ? genre : [genre];
  return arr.filter((g) => GENRES.includes(g));
}

function clampYears(ymin, ymax) {
  let min = ymin != null && ymin !== "" ? parseInt(ymin, 10) : null;
  let max = ymax != null && ymax !== "" ? parseInt(ymax, 10) : null;

  if (min != null) min = Math.max(YEAR_MIN, Math.min(YEAR_MAX, min));
  if (max != null) max = Math.max(YEAR_MIN, Math.min(YEAR_MAX, max));
  if (min != null && max != null && min > max) {
    const tmp = min;
    min = max;
    max = tmp;
  }
  return [min, max];
}

export function filterCandidates(genres = [], mode = "any", ymin = null, ymax = null) {
  const chosenSet = new Set(genres);
  const hasGenres = chosenSet.size > 0;

  return MOVIES.filter((m) => {
    if (hasGenres) {
      const mGenres = m.genres || [];
      if (mode === "exact") {
        if (mGenres.length !== chosenSet.size) return false;
        for (const g of mGenres) {
          if (!chosenSet.has(g)) return false;
        }
      } else if (mode === "all") {
        for (const g of chosenSet) {
          if (!mGenres.includes(g)) return false;
        }
      } else {
        let match = false;
        for (const g of chosenSet) {
          if (mGenres.includes(g)) {
            match = true;
            break;
          }
        }
        if (!match) return false;
      }
    }

    if (ymin != null && m.year != null && m.year < ymin) return false;
    if (ymax != null && m.year != null && m.year > ymax) return false;

    return true;
  });
}

export function getPreferences(query = {}) {
  const genres = normalizeGenres(query.genre);
  const mode = ["all", "exact"].includes(query.mode) ? query.mode : "any";
  const [ymin, ymax] = clampYears(query.ymin, query.ymax);

  const n_any = filterCandidates(genres, "any", ymin, ymax).length;
  const n_all = filterCandidates(genres, "all", ymin, ymax).length;
  const n_exact = filterCandidates(genres, "exact", ymin, ymax).length;

  return {
    filters: { genres, mode, ymin, ymax },
    n_any,
    n_all,
    n_exact,
    n_total: N_TOTAL,
  };
}

export function computeTOPSIS(candidates, weights = WEIGHTS) {
  const m = candidates.length;
  if (m === 0) {
    return {
      normalized: [],
      weighted: [],
      ideal: [0, 0, 0, 0],
      anti_ideal: [0, 0, 0, 0],
      d_plus: [],
      d_minus: [],
      cc: [],
    };
  }

  // Matriks X: m x 4
  const X = new Array(m);
  const sumSquares = [0, 0, 0, 0];

  for (let i = 0; i < m; i++) {
    const cand = candidates[i];
    const row = [cand.c1, cand.c2, cand.c3, cand.c4];
    X[i] = row;
    for (let j = 0; j < 4; j++) {
      sumSquares[j] += row[j] * row[j];
    }
  }

  const denom = sumSquares.map((sq) => Math.sqrt(sq));

  // Normalisasi r dan pembobotan v
  const r = new Array(m);
  const v = new Array(m);
  const ideal = [-Infinity, -Infinity, -Infinity, -Infinity];
  const anti_ideal = [Infinity, Infinity, Infinity, Infinity];

  for (let i = 0; i < m; i++) {
    const r_row = new Array(4);
    const v_row = new Array(4);
    for (let j = 0; j < 4; j++) {
      const r_val = denom[j] === 0 ? 0 : X[i][j] / denom[j];
      const v_val = r_val * weights[j];
      r_row[j] = r_val;
      v_row[j] = v_val;

      if (v_val > ideal[j]) ideal[j] = v_val;
      if (v_val < anti_ideal[j]) anti_ideal[j] = v_val;
    }
    r[i] = r_row;
    v[i] = v_row;
  }

  // Jarak euclidean d+ dan d-, serta cc
  const d_plus = new Array(m);
  const d_minus = new Array(m);
  const cc = new Array(m);

  for (let i = 0; i < m; i++) {
    let sumDPlusSq = 0;
    let sumDMinusSq = 0;
    for (let j = 0; j < 4; j++) {
      const diffPlus = v[i][j] - ideal[j];
      const diffMinus = v[i][j] - anti_ideal[j];
      sumDPlusSq += diffPlus * diffPlus;
      sumDMinusSq += diffMinus * diffMinus;
    }
    const dp = Math.sqrt(sumDPlusSq);
    const dm = Math.sqrt(sumDMinusSq);
    const gap = dp + dm;
    const cc_val = gap === 0 ? 0 : dm / gap;

    d_plus[i] = dp;
    d_minus[i] = dm;
    cc[i] = cc_val;
  }

  return {
    X,
    normalized: r,
    weighted: v,
    ideal,
    anti_ideal,
    d_plus,
    d_minus,
    cc,
  };
}

export function rankMovies(query = {}) {
  const started = performance.now();
  const genres = normalizeGenres(query.genre);
  const mode = ["all", "exact"].includes(query.mode) ? query.mode : "any";
  const [ymin, ymax] = clampYears(query.ymin, query.ymax);
  let top = parseInt(query.top, 10);
  if (!TOP_CHOICES.includes(top)) top = DEFAULT_TOP;

  const candidates = filterCandidates(genres, mode, ymin, ymax);
  const n_candidates = candidates.length;
  const resolved = resolveAHP(query.ahp);

  if (n_candidates === 0) {
    return {
      filters: { genres, mode, ymin, ymax },
      n_candidates: 0,
      n_total: N_TOTAL,
      top,
      top_choices: TOP_CHOICES,
      rows: [],
      weights: buildWeightRows(resolved.weights),
      weight_source: resolved.source,
      ahp: ahpPayload(resolved.ahp),
      elapsed_ms: Number((performance.now() - started).toFixed(1)),
    };
  }

  const calc = computeTOPSIS(candidates, resolved.weights);

  // Buat index array dan sort descending berdasarkan CC
  const indices = new Array(n_candidates);
  for (let i = 0; i < n_candidates; i++) indices[i] = i;

  indices.sort((a, b) => calc.cc[b] - calc.cc[a]);

  // Hitung rank min
  const ranks = new Array(n_candidates);
  let curRank = 1;
  for (let k = 0; k < n_candidates; k++) {
    const idx = indices[k];
    if (k > 0) {
      const prevIdx = indices[k - 1];
      if (Math.abs(calc.cc[idx] - calc.cc[prevIdx]) > 1e-12) {
        curRank = k + 1;
      }
    }
    ranks[idx] = curRank;
  }

  const chosenSet = new Set(genres);
  const takeCount = Math.min(top, n_candidates);
  const rows = new Array(takeCount);

  for (let k = 0; k < takeCount; k++) {
    const idx = indices[k];
    const cand = candidates[idx];
    const gList = cand.genres || [];
    const matched = gList.filter((g) => chosenSet.has(g));

    rows[k] = {
      rank: ranks[idx],
      movie_id: cand.id,
      title: cand.clean_title || cand.title,
      year: cand.year,
      genres: gList,
      matched,
      cc: Number(calc.cc[idx].toFixed(4)),
      d_plus: Number(calc.d_plus[idx].toFixed(6)),
      d_minus: Number(calc.d_minus[idx].toFixed(6)),
      c1: Number(cand.c1.toFixed(4)),
      c2: Number(cand.c2.toFixed(4)),
      c3: Number(cand.c3.toFixed(4)),
      c4: Number(cand.c4.toFixed(4)),
      poster: cand.poster || null,
      plot:
        cand.plot ||
        `Karya sinematik ${cand.clean_title || cand.title}${
          cand.year ? ` (${cand.year})` : ""
        } dalam balutan genre ${
          gList.length ? gList.join(", ") : "Sinema klasik"
        }. Terpilih berdasarkan kinerja unggul pada kriteria TOPSIS.`,
    };
  }

  return {
    filters: { genres, mode, ymin, ymax },
    n_candidates,
    n_total: N_TOTAL,
    top,
    top_choices: TOP_CHOICES,
    rows,
    weights: buildWeightRows(resolved.weights),
    weight_source: resolved.source,
    ahp: ahpPayload(resolved.ahp),
    elapsed_ms: Number((performance.now() - started).toFixed(1)),
  };
}

export function getMovieDetail(movieId, query = {}) {
  const id = parseInt(movieId, 10);
  const movie = MOVIES_MAP.get(id);

  if (!movie) {
    const err = new Error("Film tidak ditemukan");
    err.status = 404;
    throw err;
  }

  const genres = normalizeGenres(query.genre);
  const mode = ["all", "exact"].includes(query.mode) ? query.mode : "any";
  const [ymin, ymax] = clampYears(query.ymin, query.ymax);

  const candidates = filterCandidates(genres, mode, ymin, ymax);
  const hitIndex = candidates.findIndex((c) => c.id === id);
  const in_candidates = hitIndex !== -1;
  const resolved = resolveAHP(query.ahp);

  const gList = movie.genres || [];
  const payload = {
    movie_id: id,
    title: movie.title,
    display_title: movie.clean_title || movie.title,
    year: movie.year,
    genres: gList,
    filters: { genres, mode, ymin, ymax },
    in_candidates,
    weights: buildWeightRows(resolved.weights),
    weight_source: resolved.source,
    ahp: ahpPayload(resolved.ahp),
    n_total: N_TOTAL,
    poster: movie.poster || null,
    plot:
      movie.plot ||
      `Karya sinematik ${movie.clean_title || movie.title}${
        movie.year ? ` (${movie.year})` : ""
      } dalam balutan genre ${
        gList.length ? gList.join(", ") : "Sinema klasik"
      }. Terpilih berdasarkan kinerja unggul pada kriteria TOPSIS.`,
  };

  if (in_candidates) {
    const calc = computeTOPSIS(candidates, resolved.weights);
    const i = hitIndex;

    // Hitung rank film ini di antara candidates
    const ccVal = calc.cc[i];
    let rank = 1;
    for (let k = 0; k < candidates.length; k++) {
      if (calc.cc[k] > ccVal + 1e-12) {
        rank++;
      }
    }

    const steps = CRITERIA_CODES.map((code, j) => ({
      code,
      name: CRITERIA_NAME[code],
      x: Number(calc.X[i][j].toFixed(4)),
      r: Number(calc.normalized[i][j].toFixed(6)),
      w: Number(resolved.weights[j].toFixed(4)),
      v: Number(calc.weighted[i][j].toFixed(6)),
      ideal: Number(calc.ideal[j].toFixed(6)),
      anti: Number(calc.anti_ideal[j].toFixed(6)),
    }));

    Object.assign(payload, {
      steps,
      d_plus: Number(calc.d_plus[i].toFixed(6)),
      d_minus: Number(calc.d_minus[i].toFixed(6)),
      cc: Number(calc.cc[i].toFixed(6)),
      rank,
      n_candidates: candidates.length,
    });
  }

  return payload;
}
