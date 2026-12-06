/**
 * Pembantu data internal (Retroview).
 * Diadaptasi untuk client-side execution dari dataset statis + mesin TOPSIS.
 */

import {
  initData,
  isInitialized,
  getMeta,
  getPreferences,
  rankMovies,
  getMovieDetail,
} from "./topsis.js";

let initPromise = null;

async function ensureDataLoaded() {
  if (isInitialized()) return;
  if (!initPromise) {
    initPromise = fetch("/data/movies.json")
      .then((res) => {
        if (!res.ok) throw new Error("Gagal memuat dataset film.");
        return res.json();
      })
      .then((records) => {
        initData(records);
      })
      .catch((err) => {
        initPromise = null;
        throw err;
      });
  }
  await initPromise;
}

function parseQuery(searchParams) {
  return {
    genre: searchParams.getAll("genre"),
    mode: searchParams.get("mode") || "any",
    ymin: searchParams.get("ymin"),
    ymax: searchParams.get("ymax"),
    top: searchParams.get("top"),
    ahp: searchParams.get("ahp"),
  };
}

export async function fetchJSON(path, { signal } = {}) {
  if (signal?.aborted) {
    const error = new Error("Permintaan dibatalkan.");
    error.name = "AbortError";
    throw error;
  }

  // Intersep rute internal /api/* langsung ke topsis engine
  if (path.startsWith("/api/")) {
    await ensureDataLoaded();

    if (signal?.aborted) {
      const error = new Error("Permintaan dibatalkan.");
      error.name = "AbortError";
      throw error;
    }

    const dummyBase = "http://localhost";
    const parsedUrl = new URL(path, dummyBase);
    const pathname = parsedUrl.pathname;
    const query = parseQuery(parsedUrl.searchParams);

    if (pathname === "/api/meta") {
      return getMeta();
    }

    if (pathname === "/api/preferences") {
      return getPreferences(query);
    }

    if (pathname === "/api/rank") {
      return rankMovies(query);
    }

    const movieMatch = pathname.match(/^\/api\/movie\/([^/?#]+)/);
    if (movieMatch) {
      const id = decodeURIComponent(movieMatch[1]);
      return getMovieDetail(id, query);
    }

    const error = new Error("Endpoint tidak ditemukan.");
    error.status = 404;
    throw error;
  }

  // Fallback ke network fetch bila ada path selain /api
  let response;
  try {
    response = await fetch(path, {
      signal,
      headers: { Accept: "application/json" },
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    const wrapped = new Error("Tidak bisa menghubungi server.");
    wrapped.cause = error;
    throw wrapped;
  }

  const raw = await response.text();
  let data = null;
  if (raw) {
    try {
      data = JSON.parse(raw);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    let message = `Permintaan gagal (${response.status}).`;
    if (data && typeof data.detail === "string" && data.detail) {
      message = data.detail;
    } else if (data && Array.isArray(data.detail)) {
      message = "Permintaan tidak valid.";
    }
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return data;
}

/**
 * Bangun query string. Nilai kosong/null dibuang, array diulang
 * dengan key yang sama (`genre=Drama&genre=Comedy`).
 */
export function buildQuery(params = {}) {
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value === null || value === undefined || value === "") continue;

    if (Array.isArray(value)) {
      for (const item of value) {
        if (item === null || item === undefined || item === "") continue;
        search.append(key, String(item));
      }
      continue;
    }

    search.append(key, String(value));
  }

  return search.toString();
}
