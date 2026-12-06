import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { initData, getMeta, getPreferences, rankMovies, getMovieDetail } from "./frontend/src/lib/topsis.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataPath = path.join(__dirname, "frontend/public/data/movies.json");
const rawData = JSON.parse(fs.readFileSync(dataPath, "utf-8"));

initData(rawData);

// Test 1: getMeta
const meta = getMeta();
assert.strictEqual(meta.n_total, 3662);
assert.strictEqual(meta.year_min, 1902);
assert.strictEqual(meta.year_max, 1999);

// Test 2: rankMovies with genre Action & Drama (mode: all)
const rankRes = rankMovies({ genre: ["Action", "Drama"], mode: "all", top: 10 });
assert.strictEqual(rankRes.n_candidates, 201);
assert.strictEqual(rankRes.rows.length, 10);
const top5Ids = rankRes.rows.slice(0, 5).map(r => r.movie_id);
assert.deepStrictEqual(top5Ids, [110, 2959, 2028, 293, 1208]);
assert.strictEqual(rankRes.rows[0].cc, 0.9249);
assert.strictEqual(rankRes.rows[1].cc, 0.9204);

// Test 3: getMovieDetail for Fight Club
const detail = getMovieDetail(2959, { genre: ["Action", "Drama"], mode: "all" });
assert.strictEqual(detail.movie_id, 2959);
assert.strictEqual(detail.rank, 2);
assert.strictEqual(detail.in_candidates, true);
assert.strictEqual(detail.steps.length, 4);

// Test 4: empty candidates (e.g. Film-Noir + Children with mode 'all')
const emptyRes = rankMovies({ genre: ["Film-Noir", "Children"], mode: "all" });
assert.strictEqual(emptyRes.rows.length, 0);
assert.strictEqual(emptyRes.n_candidates, 0);

console.log("PASS: Client TOPSIS matches Python TOPSIS exactly!");
