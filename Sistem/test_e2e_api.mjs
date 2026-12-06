import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Mock global.fetch for static files
const originalFetch = globalThis.fetch;
globalThis.fetch = async (url, options) => {
  if (url === "/data/movies.json") {
    const filePath = path.join(__dirname, "frontend/public/data/movies.json");
    const content = fs.readFileSync(filePath, "utf-8");
    return {
      ok: true,
      status: 200,
      json: async () => JSON.parse(content),
      text: async () => content,
    };
  }
  return {
    ok: false,
    status: 404,
    text: async () => "Not found",
  };
};

// Import api module
const { fetchJSON, buildQuery } = await import("./frontend/src/lib/api.js");

async function runTests() {
  console.log("Running E2E tests for Retroview client-side API...");

  // 1. Meta
  const meta = await fetchJSON("/api/meta");
  assert.strictEqual(meta.n_total, 3662);
  assert.strictEqual(meta.genres.length > 10, true);
  console.log("✓ /api/meta verified");

  // 2. Preferences
  const pref = await fetchJSON("/api/preferences?genre=Drama&mode=all&ymin=1990&ymax=1999");
  assert.strictEqual(pref.filters.mode, "all");
  assert.strictEqual(pref.filters.ymin, 1990);
  assert.strictEqual(pref.filters.ymax, 1999);
  assert.strictEqual(pref.n_all > 0, true);
  console.log("✓ /api/preferences verified");

  // 3. Rank
  const rank = await fetchJSON("/api/rank?genre=Action&top=10");
  assert.strictEqual(rank.rows.length, 10);
  assert.strictEqual(rank.rows[0].movie_id, 260); // Star Wars
  assert.strictEqual(rank.rows[0].rank, 1);
  console.log("✓ /api/rank verified");

  // 4. Movie Detail
  const detail = await fetchJSON("/api/movie/260?genre=Action");
  assert.strictEqual(detail.movie_id, 260);
  assert.strictEqual(detail.in_candidates, true);
  assert.strictEqual(detail.steps.length, 4);
  console.log("✓ /api/movie/:id verified");

  // 5. Exact match preference
  const prefExact = await fetchJSON("/api/preferences?genre=Children&mode=exact");
  assert.strictEqual(prefExact.filters.mode, "exact");
  assert.strictEqual(typeof prefExact.n_exact, "number");
  assert.strictEqual(prefExact.n_any >= prefExact.n_all, true);
  assert.strictEqual(prefExact.n_all >= prefExact.n_exact, true);
  console.log(`✓ /api/preferences mode=exact verified (any=${prefExact.n_any}, all=${prefExact.n_all}, exact=${prefExact.n_exact})`);

  // 6. Rank exact mode
  const rankExact = await fetchJSON("/api/rank?genre=Children&mode=exact&top=20");
  for (const row of rankExact.rows) {
    assert.deepStrictEqual(row.genres, ["Children"], `Expected only Children, got ${row.genres}`);
  }
  console.log("✓ /api/rank with mode=exact verified (all movies have exactly selected genres)");

  // 7. 404 Movie
  let error404 = null;
  try {
    await fetchJSON("/api/movie/9999999");
  } catch (err) {
    error404 = err;
  }
  assert.strictEqual(error404?.status, 404);
  console.log("✓ 404 handling verified");

  console.log("ALL E2E CLIENT-SIDE TESTS PASSED!");
}

runTests().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});
