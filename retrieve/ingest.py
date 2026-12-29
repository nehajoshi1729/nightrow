"""Upsert Nightrow vibe documents into local Chroma. Does not embed TMDB overviews."""
from __future__ import annotations

import json
import sqlite3
import sys
from pathlib import Path

from chromadb import PersistentClient
from sentence_transformers import SentenceTransformer

ROOT = Path(__file__).resolve().parents[1]
DB = ROOT / "data" / "nightrow.db"
CHROMA = ROOT / "data" / "chroma"


def main() -> None:
    if not DB.exists():
        print("no sqlite yet; open the app once", file=sys.stderr)
        sys.exit(1)
    conn = sqlite3.connect(DB)
    rows = conn.execute("SELECT id, vibe, year, genre_ids FROM titles").fetchall()
    model = SentenceTransformer("all-MiniLM-L6-v2")
    client = PersistentClient(path=str(CHROMA))
    col = client.get_or_create_collection("nightrow-vibes")
    ids = [r[0] for r in rows]
    docs = [r[1] or "" for r in rows]
    meta = [
        {"year": r[2] or 0, "genres": r[3] or "[]"}
        for r in rows
    ]
    embeddings = model.encode(docs).tolist()
    col.upsert(ids=ids, documents=docs, embeddings=embeddings, metadatas=meta)
    print(json.dumps({"upserted": len(ids)}))


if __name__ == "__main__":
    main()
