"""Menggabungkan output notebook dengan metadata genre.

Input:
    data/dataset_topsis_temporal.csv  <- diekspor oleh Eksperimen_Final.ipynb
    data/movies.csv                   <- MovieLens ml-32m

Output:
    data/film_topsis.csv              <- dipakai oleh app.py

Jalankan ulang skrip ini setiap kali notebook diekspor dengan parameter baru:
    python build_dataset.py
"""

from pathlib import Path

import pandas as pd

BASE = Path(__file__).resolve().parent
DATA = BASE / "data"

topsis_path = DATA / "dataset_topsis_temporal.csv"
movies_path = DATA / "movies.csv"
output_path = DATA / "film_topsis.csv"


def main() -> None:
    topsis = pd.read_csv(topsis_path)
    movies = pd.read_csv(movies_path)

    movies["movie_id"] = movies["movieId"]
    movies["release_year"] = pd.to_numeric(
        movies["title"].str.extract(r"\((\d{4})\)\s*$")[0], errors="coerce"
    )

    df = topsis.merge(
        movies[["movie_id", "genres", "release_year"]], on="movie_id", how="left"
    )
    df["release_year"] = df["release_year"].astype("Int64")

    df = df[["movie_id", "title", "release_year", "genres", "C1", "C2", "C3", "C4"]]
    df.to_csv(output_path, index=False)

    print(f"Tersimpan : {output_path}")
    print(f"Baris     : {len(df)}")
    print(f"Kolom     : {df.columns.tolist()}")
    print(f"Tanpa genre: {int((df['genres'].isna() | (df['genres'] == '(no genres listed)')).sum())}")
    print(f"Tanpa tahun: {int(df['release_year'].isna().sum())}")


if __name__ == "__main__":
    main()
