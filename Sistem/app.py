"""API JSON untuk sistem pemilihan film (TOPSIS) + penyaji frontend React.

Frontend React dibangun dengan Vite ke folder `frontend/dist`; FastAPI
menyajikan hasil build itu. Perhitungan utama di browser memakai mesin
TOPSIS/AHP client-side, sedangkan endpoint Python di file ini dipertahankan
sebagai API legacy.

Alur halaman (ditangani React Router):
    /            halaman tamu + ringkasan SPK
    /genre       pilih genre
    /prioritas   bobot AHP (4 dropdown prioritas 1-9 + validasi CR)
    /preferensi  cara pencocokan + rentang tahun
    /hasil       ranking TOPSIS
    /film/{id}   rincian perhitungan

Bobot kriteria dapat diubah pengguna; alternatif film tetap terkunci.

Menjalankan:
    cd frontend && npm run build     (sekali setiap UI diubah)
    python -m uvicorn app:app --port 8000
"""

from __future__ import annotations

import json
import re
import time
import urllib.request
from pathlib import Path
from typing import Optional

import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import FileResponse, HTMLResponse
from fastapi.staticfiles import StaticFiles

from topsis_core import (
    CRITERIA,
    all_genres,
    apply_preferences,
    rank,
    topsis,
)

BASE = Path(__file__).resolve().parent
DATA_PATH = BASE / "data" / "film_topsis.csv"
LINKS_PATH = BASE / "data" / "links.csv"
POSTERS_CACHE_PATH = BASE / "data" / "posters_cache.json"
PLOTS_CACHE_PATH = BASE / "data" / "plots_cache.json"
DIST = BASE / "frontend" / "dist"

IMDB_MAP: dict[int, str] = {}
if LINKS_PATH.exists():
    try:
        _ldf = pd.read_csv(LINKS_PATH)
        for _, _r in _ldf.dropna(subset=["movieId", "imdbId"]).iterrows():
            IMDB_MAP[int(_r["movieId"])] = f"tt{int(_r['imdbId']):07d}"
    except Exception:
        pass

POSTERS_CACHE: dict[str, str] = {}
if POSTERS_CACHE_PATH.exists():
    try:
        POSTERS_CACHE = json.loads(POSTERS_CACHE_PATH.read_text(encoding="utf-8"))
    except Exception:
        POSTERS_CACHE = {}

PLOTS_CACHE: dict[str, str] = {}
if PLOTS_CACHE_PATH.exists():
    try:
        PLOTS_CACHE = json.loads(PLOTS_CACHE_PATH.read_text(encoding="utf-8"))
    except Exception:
        PLOTS_CACHE = {}


def get_poster_sync(movie_id: int) -> Optional[str]:
    s_mid = str(movie_id)
    if s_mid in POSTERS_CACHE:
        return POSTERS_CACHE[s_mid]
    tt = IMDB_MAP.get(movie_id)
    if not tt:
        return None
    try:
        url = f"http://www.omdbapi.com/?i={tt}&apikey=trilogy"
        req = urllib.request.Request(url, headers={"User-Agent": "MovieTOPSIS/1.0"})
        with urllib.request.urlopen(req, timeout=2.5) as resp:
            data = json.loads(resp.read().decode("utf-8", "ignore"))
            poster = data.get("Poster")
            plot = data.get("Plot")
            if poster and poster != "N/A" and poster.startswith("http"):
                POSTERS_CACHE[s_mid] = poster
                try:
                    POSTERS_CACHE_PATH.write_text(
                        json.dumps(POSTERS_CACHE, indent=2), encoding="utf-8"
                    )
                except Exception:
                    pass
            if plot and plot != "N/A" and s_mid not in PLOTS_CACHE:
                PLOTS_CACHE[s_mid] = plot
                try:
                    PLOTS_CACHE_PATH.write_text(
                        json.dumps(PLOTS_CACHE, indent=2, ensure_ascii=False), encoding="utf-8"
                    )
                except Exception:
                    pass
            return poster if (poster and poster != "N/A" and poster.startswith("http")) else None
    except Exception:
        pass
    return None


def get_plot_sync(
    movie_id: int,
    title: str = "",
    year: Optional[int] = None,
    genres: Optional[list[str]] = None,
) -> str:
    s_mid = str(movie_id)
    if s_mid in PLOTS_CACHE and PLOTS_CACHE[s_mid]:
        return PLOTS_CACHE[s_mid]

    tt = IMDB_MAP.get(movie_id)
    if tt:
        try:
            url = f"http://www.omdbapi.com/?i={tt}&apikey=trilogy"
            req = urllib.request.Request(url, headers={"User-Agent": "MovieTOPSIS/1.0"})
            with urllib.request.urlopen(req, timeout=2.5) as resp:
                data = json.loads(resp.read().decode("utf-8", "ignore"))
                plot = data.get("Plot")
                poster = data.get("Poster")
                if plot and plot != "N/A":
                    PLOTS_CACHE[s_mid] = plot
                    try:
                        PLOTS_CACHE_PATH.write_text(
                            json.dumps(PLOTS_CACHE, indent=2, ensure_ascii=False), encoding="utf-8"
                        )
                    except Exception:
                        pass
                    if poster and poster != "N/A" and poster.startswith("http") and s_mid not in POSTERS_CACHE:
                        POSTERS_CACHE[s_mid] = poster
                        try:
                            POSTERS_CACHE_PATH.write_text(
                                json.dumps(POSTERS_CACHE, indent=2), encoding="utf-8"
                            )
                        except Exception:
                            pass
                    return plot
        except Exception:
            pass

    # Sinopsis informatif berbasis metadata film
    g_str = ", ".join(genres) if genres else "Sinema klasik"
    y_str = f" ({year})" if year else ""
    t_clean = clean_title(title) if title else "Film ini"
    return f"Karya sinematik {t_clean}{y_str} dalam balutan genre {g_str}. Terpilih berdasarkan kinerja unggul pada kriteria TOPSIS."

app = FastAPI(title="Sistem Pemilihan Film - TOPSIS")
app.mount(
    "/assets",
    StaticFiles(directory=DIST / "assets", check_dir=False),
    name="assets",
)

# --------------------------------------------------------------------------
# Data
# --------------------------------------------------------------------------
DF = pd.read_csv(DATA_PATH)
DF["release_year"] = pd.to_numeric(DF["release_year"], errors="coerce")
DF["genres"] = DF["genres"].fillna("")
DF["genre_list"] = DF["genres"].apply(
    lambda s: [
        g.strip()
        for g in str(s).split("|")
        if g.strip() and g.strip() != "(no genres listed)"
    ]
)

GENRES = all_genres(DF)
GENRE_COUNTS = {g: int(DF["genre_list"].apply(lambda L, g=g: g in L).sum()) for g in GENRES}
YEAR_MIN = int(DF["release_year"].min())
YEAR_MAX = int(DF["release_year"].max())
N_TOTAL = len(DF)

# --------------------------------------------------------------------------
# Bobot tetap
# --------------------------------------------------------------------------
WEIGHTS = np.array([0.40, 0.25, 0.25, 0.10])

CRITERIA_NAME = {
    "C1": "Kualitas prediktif",
    "C2": "Konsistensi penilaian",
    "C3": "Apresiasi historis",
    "C4": "Keterlibatan tag",
}

CRITERIA_LEVEL = {
    "C1": "Sangat tinggi",
    "C2": "Tinggi",
    "C3": "Tinggi",
    "C4": "Pendukung",
}

CRITERIA_DESC = {
    "C1": "Prediksi rating setelah 2015 dari model Random Forest, dihitung out-of-fold.",
    "C2": "1 / (1 + simpangan baku rating historis). Nilai besar berarti penilaian penonton seragam.",
    "C3": "Proporsi rating 4 ke atas pada rating sebelum 1 Januari 2015.",
    "C4": "log1p jumlah tag sebelum 1 Januari 2015.",
}

TOP_CHOICES = [10, 20, 50, 100]
DEFAULT_TOP = 20

WEIGHT_ROWS = [
    {
        "code": code,
        "name": CRITERIA_NAME[code],
        "level": CRITERIA_LEVEL[code],
        "desc": CRITERIA_DESC[code],
        "value": float(w),
        "pct": round(float(w) * 100),
    }
    for code, w in zip(CRITERIA, WEIGHTS)
]


# --------------------------------------------------------------------------
# Pembantu
# --------------------------------------------------------------------------
def fix_articles(s: str) -> str:
    s = s.strip()
    m = re.match(
        r"^(.*?),\s*(The|A|An|Le|La|Les|Der|Die|Das|El|Il|L\')\s*$", s, re.IGNORECASE
    )
    if m:
        art = m.group(2)
        rest = m.group(1).strip()
        if art.endswith("'"):
            return f"{art}{rest}"
        return f"{art.capitalize()} {rest}"
    return s


def clean_title(title: str) -> str:
    """Bersihkan judul: hapus tahun dan kembalikan artikel (The, A, An) ke depan."""
    t = re.sub(r"\s*\(\d{4}\)\s*$", "", str(title)).strip()
    m = re.match(r"^(.*?)\s*(\(.*?\))\s*$", t)
    if m:
        main_part = fix_articles(m.group(1))
        paren_inner = m.group(2)[1:-1]
        paren_part = f"({fix_articles(paren_inner)})"
        return f"{main_part} {paren_part}".strip()
    return fix_articles(t)


def norm_mode(mode: str) -> str:
    if mode in ("all", "exact"):
        return mode
    return "any"


def clamp_years(ymin: Optional[int], ymax: Optional[int]) -> tuple[Optional[int], Optional[int]]:
    """Batasi tahun ke rentang data; tukar bila urutannya terbalik."""
    if ymin is not None:
        ymin = max(YEAR_MIN, min(YEAR_MAX, int(ymin)))
    if ymax is not None:
        ymax = max(YEAR_MIN, min(YEAR_MAX, int(ymax)))
    if ymin is not None and ymax is not None and ymin > ymax:
        ymin, ymax = ymax, ymin
    return ymin, ymax


def valid_genres(genre: list[str]) -> list[str]:
    return [g for g in genre if g in GENRES]


def filters_dict(
    genres: list[str], mode: str, ymin: Optional[int], ymax: Optional[int]
) -> dict:
    return {"genres": genres, "mode": mode, "ymin": ymin, "ymax": ymax}


def summary_rows(ranked: pd.DataFrame, top: int, chosen: list[str]) -> list[dict]:
    rows: list[dict] = []
    for idx, (_, r) in enumerate(ranked.head(top).iterrows()):
        g_list = list(r["genre_list"])
        year = int(r["release_year"]) if pd.notna(r["release_year"]) else None
        mid = int(r["movie_id"])
        # Ambil poster (top 10 dicari, sisanya dari cache atau dicari)
        poster = get_poster_sync(mid) if idx < 10 else POSTERS_CACHE.get(str(mid))
        plot = get_plot_sync(mid, r["title"], year, g_list)
        rows.append(
            {
                "rank": int(r["Rank"]),
                "movie_id": mid,
                "title": clean_title(r["title"]),
                "year": year,
                "genres": g_list,
                "matched": [g for g in g_list if g in chosen],
                "cc": round(float(r["CC"]), 4),
                "d_plus": round(float(r["D_Plus"]), 6),
                "d_minus": round(float(r["D_Minus"]), 6),
                "c1": round(float(r["C1"]), 4),
                "c2": round(float(r["C2"]), 4),
                "c3": round(float(r["C3"]), 4),
                "c4": round(float(r["C4"]), 4),
                "poster": poster,
                "plot": plot,
            }
        )
    return rows


# --------------------------------------------------------------------------
# API
# --------------------------------------------------------------------------
@app.get("/api/meta")
def api_meta() -> dict:
    return {
        "n_total": N_TOTAL,
        "n_genres": len(GENRES),
        "year_min": YEAR_MIN,
        "year_max": YEAR_MAX,
        "genres": [{"name": g, "count": GENRE_COUNTS[g]} for g in GENRES],
        "weights": WEIGHT_ROWS,
        "top_choices": TOP_CHOICES,
    }


@app.get("/api/preferences")
def api_preferences(
    genre: list[str] = Query(default=[]),
    mode: str = Query(default="any"),
    ymin: Optional[int] = Query(default=None),
    ymax: Optional[int] = Query(default=None),
) -> dict:
    chosen = valid_genres(genre)
    mode = norm_mode(mode)
    ymin, ymax = clamp_years(ymin, ymax)

    return {
        "filters": filters_dict(chosen, mode, ymin, ymax),
        "n_any": len(apply_preferences(DF, chosen, "any", ymin, ymax)),
        "n_all": len(apply_preferences(DF, chosen, "all", ymin, ymax)),
        "n_exact": len(apply_preferences(DF, chosen, "exact", ymin, ymax)),
        "n_total": N_TOTAL,
    }


@app.get("/api/rank")
def api_rank(
    genre: list[str] = Query(default=[]),
    mode: str = Query(default="any"),
    ymin: Optional[int] = Query(default=None),
    ymax: Optional[int] = Query(default=None),
    top: int = Query(default=DEFAULT_TOP),
) -> dict:
    started = time.perf_counter()

    chosen = valid_genres(genre)
    mode = norm_mode(mode)
    ymin, ymax = clamp_years(ymin, ymax)
    if top not in TOP_CHOICES:
        top = DEFAULT_TOP

    candidates = apply_preferences(DF, chosen, mode, ymin, ymax)
    rows: list[dict] = []
    if len(candidates):
        ranked, _ = rank(candidates, WEIGHTS)
        rows = summary_rows(ranked, top, chosen)

    return {
        "filters": filters_dict(chosen, mode, ymin, ymax),
        "n_candidates": len(candidates),
        "n_total": N_TOTAL,
        "top": top,
        "top_choices": TOP_CHOICES,
        "rows": rows,
        "weights": WEIGHT_ROWS,
        "elapsed_ms": round((time.perf_counter() - started) * 1000, 1),
    }


@app.get("/api/movie/{movie_id}")
def api_movie(
    movie_id: int,
    genre: list[str] = Query(default=[]),
    mode: str = Query(default="any"),
    ymin: Optional[int] = Query(default=None),
    ymax: Optional[int] = Query(default=None),
) -> dict:
    chosen = valid_genres(genre)
    mode = norm_mode(mode)
    ymin, ymax = clamp_years(ymin, ymax)

    row = DF[DF["movie_id"] == movie_id]
    if row.empty:
        raise HTTPException(status_code=404, detail="Film tidak ditemukan")

    detail_row = row.iloc[0]
    year = int(detail_row["release_year"]) if pd.notna(detail_row["release_year"]) else None

    candidates = apply_preferences(DF, chosen, mode, ymin, ymax)
    sub = candidates.reset_index(drop=True)
    hits = sub.index[sub["movie_id"] == movie_id]
    in_candidates = len(hits) > 0

    payload: dict = {
        "movie_id": int(movie_id),
        "title": detail_row["title"],
        "display_title": clean_title(detail_row["title"]),
        "year": year,
        "genres": list(detail_row["genre_list"]),
        "filters": filters_dict(chosen, mode, ymin, ymax),
        "in_candidates": in_candidates,
        "weights": WEIGHT_ROWS,
        "n_total": N_TOTAL,
        "poster": get_poster_sync(int(movie_id)),
        "plot": get_plot_sync(
            int(movie_id), detail_row["title"], year, list(detail_row["genre_list"])
        ),
    }

    if in_candidates:
        i = int(hits[0])
        X = sub[CRITERIA].to_numpy(dtype=float)
        calc = topsis(X, WEIGHTS)

        r = calc["normalized"][i]
        v = calc["weighted"][i]
        ordered = pd.Series(calc["cc"]).rank(ascending=False, method="min").astype(int)

        payload.update(
            {
                "steps": [
                    {
                        "code": code,
                        "name": CRITERIA_NAME[code],
                        "x": round(float(X[i][j]), 4),
                        "r": round(float(r[j]), 6),
                        "w": round(float(WEIGHTS[j]), 4),
                        "v": round(float(v[j]), 6),
                        "ideal": round(float(calc["ideal"][j]), 6),
                        "anti": round(float(calc["anti_ideal"][j]), 6),
                    }
                    for j, code in enumerate(CRITERIA)
                ],
                "d_plus": round(float(calc["d_plus"][i]), 6),
                "d_minus": round(float(calc["d_minus"][i]), 6),
                "cc": round(float(calc["cc"][i]), 6),
                "rank": int(ordered[i]),
                "n_candidates": len(sub),
            }
        )

    return payload


@app.get("/api/poster/{movie_id}")
def api_poster(movie_id: int) -> dict:
    poster = get_poster_sync(movie_id)
    return {"movie_id": movie_id, "poster": poster}


# --------------------------------------------------------------------------
# Frontend (React build)
# --------------------------------------------------------------------------
@app.get("/{full_path:path}", response_class=HTMLResponse)
def spa(full_path: str):
    """Sajikan hasil build Vite; semua route non-API jatuh ke index.html."""
    if full_path.startswith("api/") or full_path == "api":
        raise HTTPException(status_code=404, detail="Endpoint tidak ditemukan")

    if full_path:
        candidate = DIST / full_path
        if candidate.is_file():
            return FileResponse(candidate)

    index = DIST / "index.html"
    if not index.exists():
        return HTMLResponse(
            "<h1>Frontend belum dibangun</h1>"
            "<p>Jalankan <code>npm install</code> lalu <code>npm run build</code> "
            "di folder <code>frontend</code>, kemudian restart server.</p>",
            status_code=503,
        )
    return FileResponse(index)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app:app", host="127.0.0.1", port=8000, reload=True)
