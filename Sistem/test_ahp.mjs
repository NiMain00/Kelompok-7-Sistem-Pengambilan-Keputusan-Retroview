import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  AHP_CRITERIA,
  AHP_PAIRS,
  DEFAULT_AHP_VALUES,
  buildPairwiseMatrix,
  computeAHP,
  describePairwise,
  formatPairwiseValue,
  isDefaultAHP,
  judgmentToValue,
  parseAHPParam,
  serializeAHP,
  signedToValue,
  valueToJudgment,
  valueToSigned,
} from "./frontend/src/lib/ahp.js";
import {
  getMovieDetail,
  initData,
  rankMovies,
} from "./frontend/src/lib/topsis.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataPath = path.join(__dirname, "frontend/public/data/movies.json");
const rawData = JSON.parse(fs.readFileSync(dataPath, "utf-8"));
initData(rawData);

// 1. Default researcher PCM produces the locked AHP weights and a valid CR.
const defaultAHP = computeAHP(DEFAULT_AHP_VALUES);
assert.strictEqual(AHP_PAIRS.length, 6);
assert.strictEqual(AHP_CRITERIA.length, 4);
assert.deepStrictEqual(DEFAULT_AHP_VALUES, [3, 2, 5, 0.5, 2, 3]);
assert.ok(Math.abs(defaultAHP.weights[0] - 0.4828856) < 1e-6);
assert.ok(Math.abs(defaultAHP.weights[1] - 0.1569899) < 1e-6);
assert.ok(Math.abs(defaultAHP.weights[2] - 0.2719745) < 1e-6);
assert.ok(Math.abs(defaultAHP.weights[3] - 0.0881501) < 1e-6);
assert.ok(Math.abs(defaultAHP.cr - 0.005378) < 1e-6);
assert.ok(defaultAHP.cr < 0.1);
assert.strictEqual(defaultAHP.consistent, true);
assert.strictEqual(defaultAHP.isDefault, true);

// 2. Pairwise matrix is reciprocal and mirrors the six user judgments.
const matrix = buildPairwiseMatrix([3, 2, 5, 0.5, 2, 3]);
assert.strictEqual(matrix.length, 4);
assert.strictEqual(matrix[0][0], 1);
assert.strictEqual(matrix[0][1], 3);
assert.strictEqual(matrix[1][0], 1 / 3);
assert.strictEqual(matrix[1][2], 0.5);
assert.strictEqual(matrix[2][1], 2);
for (let i = 0; i < 4; i++) {
  for (let j = 0; j < 4; j++) {
    assert.ok(Math.abs(matrix[i][j] * matrix[j][i] - 1) < 1e-12);
  }
}

// 3. Equal judgments produce equal weights and a perfect CR. Equal weights
// are a legitimate AHP result once the inputs are pairwise comparisons.
const equalAHP = computeAHP([1, 1, 1, 1, 1, 1]);
for (const weight of equalAHP.weights) {
  assert.ok(Math.abs(weight - 0.25) < 1e-12);
}
assert.ok(equalAHP.cr < 1e-12);
assert.strictEqual(equalAHP.consistent, true);

// 4. Contradictory judgments are rejected by the consistency ratio.
const inconsistentAHP = computeAHP([9, 9, 9, 9, 9, 9]);
assert.ok(inconsistentAHP.cr > 0.1);
assert.strictEqual(inconsistentAHP.consistent, false);

// 5. Slider encoding: 17 stops from 9 (left) to 1/9 (right).
assert.strictEqual(signedToValue(-8), 9);
assert.strictEqual(signedToValue(-2), 3);
assert.strictEqual(signedToValue(-1), 2);
assert.strictEqual(signedToValue(0), 1);
assert.strictEqual(signedToValue(1), 0.5);
assert.strictEqual(signedToValue(8), 1 / 9);
assert.strictEqual(valueToSigned(9), -8);
assert.strictEqual(valueToSigned(3), -2);
assert.strictEqual(valueToSigned(0.5), 1);
assert.strictEqual(valueToSigned(1 / 3), 2);

// 6. URL encoding is strict: six positive values 1/9..9, otherwise fallback.
assert.deepStrictEqual(parseAHPParam("3,2,5,0.5,2,3"), [3, 2, 5, 0.5, 2, 3]);
assert.strictEqual(parseAHPParam("3,2,5"), null);
assert.strictEqual(parseAHPParam("3,2,5,0,2,3"), null);
assert.strictEqual(parseAHPParam("3,2,5,10,2,3"), null);
assert.strictEqual(parseAHPParam("3,2,5,0.1,2,3"), null);
assert.strictEqual(parseAHPParam("rusak"), null);
assert.strictEqual(serializeAHP([3, 2, 5, 0.5, 2, 3]), "3,2,5,0.5,2,3");
assert.strictEqual(isDefaultAHP(DEFAULT_AHP_VALUES), true);
assert.strictEqual(isDefaultAHP([1, 1, 1, 1, 1, 1]), false);
assert.throws(() => buildPairwiseMatrix([3, 2, 5]));
assert.throws(() => buildPairwiseMatrix([3, 2, 5, 0, 2, 3]));

// 6b. Slider extremes must survive URL serialization (1/9 rounds below 1/9).
for (let signed = -8; signed <= 8; signed += 1) {
  const edge = [signedToValue(signed), 1, 1, 1, 1, 1];
  const roundTrip = parseAHPParam(serializeAHP(edge));
  assert.ok(roundTrip, `Nilai slider ${signed} harus bisa dibaca kembali dari URL`);
  assert.ok(
    Math.abs(roundTrip[0] - edge[0]) < 1e-5,
    `Nilai slider ${signed} berubah saat bolak-balik URL`,
  );
}

// 7. Ranking uses the AHP values from the query, not the old constant.
const base = rankMovies({ genre: ["Action", "Drama"], mode: "all", top: 5 });
assert.strictEqual(base.weight_source, "default");
assert.strictEqual(base.ahp.consistent, true);
assert.deepStrictEqual(
  base.weights.map((weight) => weight.pct),
  [48, 16, 27, 9],
);

const personal = rankMovies({
  genre: ["Action", "Drama"],
  mode: "all",
  top: 5,
  ahp: "1,1,1,1,1,1",
});
assert.strictEqual(personal.weight_source, "ahp");
assert.deepStrictEqual(
  personal.weights.map((weight) => weight.value),
  [0.25, 0.25, 0.25, 0.25],
);
assert.notDeepStrictEqual(
  personal.rows.map((row) => row.movie_id),
  base.rows.map((row) => row.movie_id),
  "Perubahan bobot harus bisa mengubah urutan film",
);

// 8. Detail steps also use the personal weights.
const detail = getMovieDetail(2959, {
  genre: ["Action", "Drama"],
  mode: "all",
  ahp: "1,1,1,1,1,1",
});
assert.strictEqual(detail.in_candidates, true);
assert.ok(detail.steps.every((step) => Math.abs(step.w - 0.25) < 1e-12));
assert.strictEqual(detail.ahp.consistent, true);

// 9. Human-readable judgment for the comparison cards.
assert.strictEqual(describePairwise(0, 1), "Sama penting");
assert.strictEqual(describePairwise(0, 3), "C1 3x lebih penting daripada C2");
assert.strictEqual(
  describePairwise(0, 1 / 3),
  "C2 3x lebih penting daripada C1",
);

// 9b. Pairwise values display as decimals, capped at four decimal places.
assert.strictEqual(formatPairwiseValue(3), "3");
assert.strictEqual(formatPairwiseValue(1), "1");
assert.strictEqual(formatPairwiseValue(0.5), "0,5");
assert.strictEqual(formatPairwiseValue(1 / 3), "0,3333");
assert.strictEqual(formatPairwiseValue(1 / 9), "0,1111");
assert.strictEqual(formatPairwiseValue(1 / 7, 3), "0,143");

// 10. Duel wizard helpers convert between stored ratios and the UI's
// direction + intensity selection.
assert.deepStrictEqual(valueToJudgment(3), {
  direction: "left",
  intensity: 3,
});
assert.deepStrictEqual(valueToJudgment(1 / 3), {
  direction: "right",
  intensity: 3,
});
assert.deepStrictEqual(valueToJudgment(1), {
  direction: "same",
  intensity: null,
});
assert.deepStrictEqual(valueToJudgment(0.5), {
  direction: "right",
  intensity: 2,
});
assert.strictEqual(judgmentToValue("left", 4), 4);
assert.strictEqual(judgmentToValue("right", 4), 0.25);
assert.strictEqual(judgmentToValue("same"), 1);
assert.strictEqual(judgmentToValue("same", 5), 1);
assert.strictEqual(judgmentToValue("left", 1), 2);
assert.strictEqual(judgmentToValue("right", 99), 1 / 9);
assert.throws(() => judgmentToValue("tengah", 3));

console.log(
  "PASS: AHP pairwise weights, consistency ratio, URL state, and personalized ranking",
);
