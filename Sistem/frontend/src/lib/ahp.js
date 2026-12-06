/**
 * Perhitungan bobot AHP untuk empat kriteria TOPSIS.
 *
 * Pengguna tidak mengetik bobot secara langsung. Ia membandingkan
 * kriteria berpasangan pada skala Saaty 1-9; modul ini mengubah enam
 * penilaian itu menjadi matriks 4x4, bobot prioritas, dan Consistency
 * Ratio (CR). Semakin kecil CR, semakin masuk akal penilaiannya.
 */

export const AHP_CRITERIA = [
  {
    code: "C1",
    name: "Kualitas prediktif",
    desc: "Perkiraan seberapa disukai film berdasarkan pola rating historis.",
    shortDesc: "Pola rating historis.",
  },
  {
    code: "C2",
    name: "Konsistensi penilaian",
    desc: "Seberapa seragam penonton memberi rating; makin seragam, makin baik.",
    shortDesc: "Keseragaman rating penonton.",
  },
  {
    code: "C3",
    name: "Apresiasi historis",
    desc: "Banyaknya rating tinggi (>= 4) yang sudah diberikan sebelum 2015.",
    shortDesc: "Rating tinggi sebelum 2015.",
  },
  {
    code: "C4",
    name: "Keterlibatan tag",
    desc: "Seberapa aktif film ditandai komunitas lewat tag sebelum 2015.",
    shortDesc: "Tag komunitas sebelum 2015.",
  },
];

/** Enam pasangan untuk matriks segitiga bawah, urut baris C1 -> C3. */
export const AHP_PAIRS = [
  { left: 0, right: 1 },
  { left: 0, right: 2 },
  { left: 0, right: 3 },
  { left: 1, right: 2 },
  { left: 1, right: 3 },
  { left: 2, right: 3 },
];

/**
 * Penilaian awal peneliti (PCM di Eksperimen_Final):
 * C1 3x C2, C1 2x C3, C1 5x C4, C2 1/2 C3, C2 2x C4, C3 3x C4.
 */
export const DEFAULT_AHP_VALUES = [3, 2, 5, 0.5, 2, 3];

export const CR_THRESHOLD = 0.1;
export const MIN_RATIO = 1 / 9;
export const MAX_RATIO = 9;

/** Random Index Saaty untuk n = 1..10. */
const RANDOM_INDEX = {
  1: 0,
  2: 0,
  3: 0.58,
  4: 0.9,
  5: 1.12,
  6: 1.24,
  7: 1.32,
  8: 1.41,
  9: 1.45,
  10: 1.49,
};

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function normalizePairwiseValues(values) {
  if (!Array.isArray(values) || values.length !== AHP_PAIRS.length) {
    throw new Error("Jumlah perbandingan AHP harus enam.");
  }

  const numbers = values.map(Number);
  if (!numbers.every((value) => Number.isFinite(value) && value > 0)) {
    throw new Error("Nilai perbandingan AHP harus bilangan positif.");
  }
  return numbers;
}

/** Ubah enam penilaian menjadi matriks resiprokal 4x4. */
export function buildPairwiseMatrix(values) {
  const numbers = normalizePairwiseValues(values);
  const size = AHP_CRITERIA.length;
  const matrix = Array.from({ length: size }, () => Array(size).fill(1));

  AHP_PAIRS.forEach((pair, index) => {
    const value = numbers[index];
    matrix[pair.left][pair.right] = value;
    matrix[pair.right][pair.left] = 1 / value;
  });

  return matrix;
}

/**
 * Hitung bobot prioritas dengan eigenvector utama (power iteration),
 * lalu uji konsistensi memakai lambda_max, CI, dan CR.
 */
export function computeAHP(values) {
  const numbers = normalizePairwiseValues(values);
  const matrix = buildPairwiseMatrix(numbers);
  const size = matrix.length;

  let weights = Array(size).fill(1 / size);
  for (let iteration = 0; iteration < 200; iteration += 1) {
    const next = matrix.map((row) =>
      row.reduce((sum, cell, column) => sum + cell * weights[column], 0),
    );
    const total = next.reduce((sum, item) => sum + item, 0);
    if (!Number.isFinite(total) || total <= 0) {
      throw new Error("Matriks AHP tidak bisa dihitung.");
    }

    const normalized = next.map((item) => item / total);
    const difference = Math.max(
      ...normalized.map((item, index) => Math.abs(item - weights[index])),
    );
    weights = normalized;

    if (difference < 1e-13) break;
  }

  const weightedSum = matrix.map((row) =>
    row.reduce((sum, cell, column) => sum + cell * weights[column], 0),
  );
  const lambdaMax =
    weightedSum.reduce((sum, item, index) => sum + item / weights[index], 0) /
    size;
  const ci = Math.max(0, (lambdaMax - size) / (size - 1));
  const ri = RANDOM_INDEX[size] ?? 1.49;
  const cr = ri === 0 ? 0 : ci / ri;

  return {
    values: numbers,
    matrix,
    weights,
    lambdaMax,
    ci,
    ri,
    cr,
    consistent: cr < CR_THRESHOLD,
    isDefault: isDefaultAHP(numbers),
  };
}

/** Apakah penilaian masih sama persis dengan penilaian awal peneliti? */
export function isDefaultAHP(values) {
  if (!Array.isArray(values) || values.length !== DEFAULT_AHP_VALUES.length) {
    return false;
  }
  return DEFAULT_AHP_VALUES.every(
    (value, index) => Math.abs(Number(values[index]) - value) < 1e-9,
  );
}

/** Baca parameter URL `ahp=3,2,5,0.5,2,3`; null bila tidak valid. */
export function parseAHPParam(raw) {
  if (raw === null || raw === undefined) return null;
  const text = String(raw).trim();
  if (!text) return null;

  const parts = text.split(",").map((part) => Number(part.trim()));
  if (parts.length !== AHP_PAIRS.length) return null;
  if (
    parts.some(
      (value) =>
        !Number.isFinite(value) ||
        value < MIN_RATIO - 1e-6 ||
        value > MAX_RATIO + 1e-9,
    )
  ) {
    return null;
  }
  return parts;
}

/** Encode enam penilaian untuk query string (6 desimal agar 1/9 tetap valid). */
export function serializeAHP(values) {
  return normalizePairwiseValues(values)
    .map((value) => Number(value.toFixed(6)))
    .join(",");
}

/** Posisi slider -8..8 -> nilai matriks 9..1/9. */
export function signedToValue(signed) {
  const step = clamp(Math.round(Number(signed) || 0), -8, 8);
  return step <= 0 ? 1 - step : 1 / (1 + step);
}

/** Nilai matriks -> posisi slider -8..8. */
export function valueToSigned(value) {
  const ratio = clamp(Number(value) || 1, MIN_RATIO, MAX_RATIO);
  const signed = ratio >= 1 ? 1 - ratio : 1 / ratio - 1;
  return clamp(Math.round(signed), -8, 8);
}

/**
 * Ubah rasio AHP menjadi pilihan duel: arah pemenang dan intensitas 2..9.
 * Nilai 1 berarti kedua kriteria sama penting.
 */
export function valueToJudgment(value) {
  const ratio = Number(value);
  if (!Number.isFinite(ratio) || ratio <= 0) {
    return { direction: "same", intensity: null };
  }
  if (Math.abs(ratio - 1) < 1e-9) {
    return { direction: "same", intensity: null };
  }
  if (ratio > 1) {
    return { direction: "left", intensity: clamp(Math.round(ratio), 2, 9) };
  }
  return {
    direction: "right",
    intensity: clamp(Math.round(1 / ratio), 2, 9),
  };
}

/** Ubah pilihan duel menjadi rasio AHP; kebalikannya untuk arah kanan. */
export function judgmentToValue(direction, intensity) {
  if (direction === "same") return 1;

  const amount = clamp(Math.round(Number(intensity) || 2), 2, 9);
  if (direction === "left") return amount;
  if (direction === "right") return 1 / amount;
  throw new Error("Arah perbandingan AHP tidak dikenal.");
}

/** Tampilkan nilai sebagai desimal, maksimal 4 angka di belakang koma. */
export function formatPairwiseValue(value, digits = 4) {
  const ratio = Number(value);
  if (!Number.isFinite(ratio) || ratio <= 0) return "1";
  return Number(ratio.toFixed(digits)).toString().replace(".", ",");
}

/** Kalimat singkat untuk kartu perbandingan. */
export function describePairwise(pairIndex, value) {
  const pair = AHP_PAIRS[pairIndex];
  if (!pair) return "";
  const left = AHP_CRITERIA[pair.left];
  const right = AHP_CRITERIA[pair.right];
  const ratio = Number(value);

  if (Math.abs(ratio - 1) < 1e-9) return "Sama penting";
  if (ratio > 1) {
    const amount = Number(ratio.toFixed(2)).toString().replace(".", ",");
    return `${left.code} ${amount}x lebih penting daripada ${right.code}`;
  }
  const amount = Math.round(1 / ratio);
  return `${right.code} ${amount}x lebih penting daripada ${left.code}`;
}

/** Label tingkat kepentingan untuk panel hasil. */
export function weightLevel(value) {
  if (value >= 0.35) return "Sangat tinggi";
  if (value >= 0.2) return "Tinggi";
  if (value >= 0.1) return "Sedang";
  return "Pendukung";
}

export const DEFAULT_AHP = computeAHP(DEFAULT_AHP_VALUES);
export const DEFAULT_WEIGHTS = DEFAULT_AHP.weights;
