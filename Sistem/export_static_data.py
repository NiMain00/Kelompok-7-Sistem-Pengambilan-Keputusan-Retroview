import json
import re
from pathlib import Path
import pandas as pd

BASE = Path(__file__).resolve().parent
DATA_PATH = BASE / "data" / "film_topsis.csv"
POSTERS_CACHE_PATH = BASE / "data" / "posters_cache.json"
PLOTS_CACHE_PATH = BASE / "data" / "plots_cache.json"
OUT_PATH = BASE / "frontend" / "public" / "data" / "movies.json"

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
    t = re.sub(r"\s*\(\d{4}\)\s*$", "", str(title)).strip()
    m = re.match(r"^(.*?)\s*(\(.*?\))\s*$", t)
    if m:
        main_part = fix_articles(m.group(1))
        paren_inner = m.group(2)[1:-1]
        paren_part = f"({fix_articles(paren_inner)})"
        return f"{main_part} {paren_part}".strip()
    return fix_articles(t)

def export():
    df = pd.read_csv(DATA_PATH)
    
    posters = {}
    if POSTERS_CACHE_PATH.exists():
        try:
            posters = json.loads(POSTERS_CACHE_PATH.read_text(encoding="utf-8"))
        except Exception:
            pass

    plots = {}
    if PLOTS_CACHE_PATH.exists():
        try:
            plots = json.loads(PLOTS_CACHE_PATH.read_text(encoding="utf-8"))
        except Exception:
            pass

    records = []
    for _, row in df.iterrows():
        mid = int(row["movie_id"])
        s_mid = str(mid)
        raw_title = str(row["title"])
        c_title = clean_title(raw_title)
        year = int(row["release_year"]) if pd.notna(row["release_year"]) else None
        
        genres_str = str(row["genres"]) if pd.notna(row["genres"]) else ""
        genres = [
            g.strip()
            for g in genres_str.split("|")
            if g.strip() and g.strip() != "(no genres listed)"
        ]

        rec = {
            "id": mid,
            "title": raw_title,
            "clean_title": c_title,
            "year": year,
            "genres": genres,
            "c1": round(float(row["C1"]), 6),
            "c2": round(float(row["C2"]), 6),
            "c3": round(float(row["C3"]), 6),
            "c4": round(float(row["C4"]), 6),
        }
        if s_mid in posters:
            rec["poster"] = posters[s_mid]
        if s_mid in plots:
            rec["plot"] = plots[s_mid]
            
        records.append(rec)

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(records, ensure_ascii=False, separators=(',', ':')), encoding="utf-8")
    print(f"Exported {len(records)} movies to {OUT_PATH} ({OUT_PATH.stat().st_size / 1024:.1f} KB)")

if __name__ == "__main__":
    export()
