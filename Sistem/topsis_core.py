"""Inti perhitungan TOPSIS untuk sistem pemilihan film.

Modul ini murni komputasi: tidak bergantung pada Streamlit, tidak membaca file.
Semua fungsi menerima DataFrame/array dan mengembalikan hasil baru.

Skema data yang diharapkan (satu baris = satu film):
    movie_id, title, release_year, genres, genre_list, C1, C2, C3, C4

Semua kriteria bersifat BENEFIT (semakin besar semakin baik), mengikuti
keputusan metodologis di Eksperimen_Final.ipynb.
"""

from __future__ import annotations

import numpy as np
import pandas as pd

CRITERIA = ["C1", "C2", "C3", "C4"]

AHP_WEIGHTS = np.array([0.4829, 0.1570, 0.2720, 0.0882])

CRITERIA_LABEL = {
    "C1": "Kualitas prediktif (C1)",
    "C2": "Konsistensi penilaian (C2)",
    "C3": "Apresiasi historis (C3)",
    "C4": "Keterlibatan tag (C4)",
}


# --------------------------------------------------------------------------
# Memuat data
# --------------------------------------------------------------------------
def load_data(path) -> pd.DataFrame:
    """Membaca film_topsis.csv dan menambahkan kolom genre_list."""
    df = pd.read_csv(path)
    df["release_year"] = pd.to_numeric(df["release_year"], errors="coerce")
    df["genres"] = df["genres"].fillna("")
    df["genre_list"] = df["genres"].apply(
        lambda s: [
            g.strip()
            for g in str(s).split("|")
            if g.strip() and g.strip() != "(no genres listed)"
        ]
    )
    return df


# --------------------------------------------------------------------------
# Preferensi pengguna
# --------------------------------------------------------------------------
def all_genres(df: pd.DataFrame) -> list[str]:
    """Daftar genre unik yang benar-benar ada di dataset, terurut."""
    seen: set[str] = set()
    for lst in df["genre_list"]:
        seen.update(lst)
    return sorted(seen)


def apply_preferences(
    df: pd.DataFrame,
    genres: list[str] | None = None,
    genre_mode: str = "any",
    year_min: int | None = None,
    year_max: int | None = None,
) -> pd.DataFrame:
    """Menyaring alternatif berdasarkan preferensi pengguna.

    genre_mode:
        "any"   -> film lolos jika mengandung MINIMAL SATU genre terpilih
        "all"   -> film lolos jika mengandung SEMUA genre terpilih (boleh ada tambahan)
        "exact" -> film lolos HANYA jika genrenya persis sama dengan pilihan (tanpa tambahan)

    Film tanpa genre selalu gugur bila pengguna memilih genre.
    """
    out = df

    if genres:
        chosen = set(genres)
        if genre_mode == "exact":
            mask = out["genre_list"].apply(lambda L: set(L) == chosen)
        elif genre_mode == "all":
            mask = out["genre_list"].apply(lambda L: chosen.issubset(set(L)))
        else:
            mask = out["genre_list"].apply(lambda L: bool(chosen & set(L)))
        out = out[mask]

    if year_min is not None:
        out = out[out["release_year"] >= year_min]
    if year_max is not None:
        out = out[out["release_year"] <= year_max]

    return out.copy()


# --------------------------------------------------------------------------
# Bobot
# --------------------------------------------------------------------------
def equal_weights(n: int = len(CRITERIA)) -> np.ndarray:
    return np.full(n, 1.0 / n)


def entropy_weights(matrix: np.ndarray) -> tuple[np.ndarray, pd.DataFrame]:
    """Bobot objektif dengan metode entropy.

    p_ij = x_ij / sum_i x_ij
    e_j  = -k * sum_i p_ij * ln(p_ij),  k = 1 / ln(m)
    d_j  = 1 - e_j
    w_j  = d_j / sum_j d_j

    Nilai 0 diperlakukan sebagai 0 * ln(0) = 0. Jika semua d_j = 0
    (semua kriteria seragam), bobot dikembalikan sama rata.
    """
    X = np.asarray(matrix, dtype=float)
    if X.ndim != 2 or X.shape[0] == 0:
        raise ValueError("Matriks keputusan kosong.")

    m, n = X.shape
    if m == 1:
        w = equal_weights(n)
        detail = pd.DataFrame(
            {"Kriteria": CRITERIA[:n], "Entropy": np.nan, "Diversity": 0.0, "Bobot": w}
        )
        return w, detail

    col_sum = X.sum(axis=0)
    safe = np.where(col_sum == 0, 1.0, col_sum)
    P = X / safe
    P[:, col_sum == 0] = 0.0

    with np.errstate(divide="ignore", invalid="ignore"):
        PlnP = np.where(P > 0, P * np.log(P), 0.0)

    k = 1.0 / np.log(m)
    e = -k * PlnP.sum(axis=0)
    d = 1.0 - e
    total = d.sum()

    w = d / total if total > 0 else equal_weights(n)

    detail = pd.DataFrame(
        {
            "Kriteria": CRITERIA[:n],
            "Entropy": np.round(e, 6),
            "Diversity": np.round(d, 6),
            "Bobot": np.round(w, 6),
        }
    )
    return w, detail


# --------------------------------------------------------------------------
# TOPSIS
# --------------------------------------------------------------------------
def topsis(matrix: np.ndarray, weights: np.ndarray) -> dict:
    """TOPSIS dengan normalisasi vektor dan seluruh kriteria benefit.

    Mengembalikan dict berisi matriks antara agar bisa ditampilkan
    langkah perhitungannya di sistem.
    """
    X = np.asarray(matrix, dtype=float)
    w = np.asarray(weights, dtype=float)

    if X.ndim != 2:
        raise ValueError("Matriks keputusan harus 2 dimensi.")
    if w.shape[0] != X.shape[1]:
        raise ValueError("Jumlah bobot tidak sama dengan jumlah kriteria.")
    if X.shape[0] == 0:
        raise ValueError("Tidak ada alternatif untuk dihitung.")

    denom = np.sqrt((X**2).sum(axis=0))
    safe = np.where(denom == 0, 1.0, denom)
    r = X / safe
    r[:, denom == 0] = 0.0

    v = r * w
    ideal = v.max(axis=0)
    anti_ideal = v.min(axis=0)

    d_plus = np.sqrt(((v - ideal) ** 2).sum(axis=1))
    d_minus = np.sqrt(((v - anti_ideal) ** 2).sum(axis=1))

    gap = d_plus + d_minus
    cc = np.where(gap == 0, 0.0, d_minus / np.where(gap == 0, 1.0, gap))

    return {
        "normalized": r,
        "weighted": v,
        "ideal": ideal,
        "anti_ideal": anti_ideal,
        "d_plus": d_plus,
        "d_minus": d_minus,
        "cc": cc,
    }


def rank(
    df: pd.DataFrame,
    weights: np.ndarray | None = None,
    criteria: list[str] | None = None,
) -> tuple[pd.DataFrame, dict]:
    """Merangking DataFrame film dengan TOPSIS.

    Kolom tambahan: D_Plus, D_Minus, CC, Rank, Genre_Cocok.
    Rank 1 = CC terbesar. Seri ditandai dengan Rank yang sama.
    """
    criteria = criteria or CRITERIA
    if weights is None:
        weights = AHP_WEIGHTS if len(criteria) == 4 else equal_weights(len(criteria))

    result = df.reset_index(drop=True).copy()
    X = result[criteria].to_numpy(dtype=float)
    calc = topsis(X, weights)

    result["D_Plus"] = calc["d_plus"]
    result["D_Minus"] = calc["d_minus"]
    result["CC"] = calc["cc"]
    result["Rank"] = result["CC"].rank(ascending=False, method="min").astype(int)
    result = result.sort_values(["Rank", "movie_id"]).reset_index(drop=True)

    calc["weights"] = np.asarray(weights, dtype=float)
    calc["ideal_df"] = pd.DataFrame(
        {"Kriteria": criteria, "Ideal": calc["ideal"], "Anti_Ideal": calc["anti_ideal"]}
    )
    return result, calc


def highlight_genres(row: pd.Series, chosen: list[str]) -> str:
    """Daftar genre film, dengan genre pilihan pengguna ditandai."""
    if not chosen:
        return ", ".join(row["genre_list"])
    chosen_set = set(chosen)
    return ", ".join(
        f"**{g}**" if g in chosen_set else g for g in row["genre_list"]
    )
