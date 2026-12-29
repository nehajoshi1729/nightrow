"""Query local Chroma with a spoken/typed string. Prints JSON ids."""
from __future__ import annotations

import json
import sys
from pathlib import Path

from chromadb import PersistentClient
from sentence_transformers import SentenceTransformer

ROOT = Path(__file__).resolve().parents[1]
CHROMA = ROOT / "data" / "chroma"


def main() -> None:
    q = " ".join(sys.argv[1:]).strip()
    if not q:
        print("[]")
        return
    model = SentenceTransformer("all-MiniLM-L6-v2")
    client = PersistentClient(path=str(CHROMA))
    col = client.get_or_create_collection("nightrow-vibes")
    emb = model.encode([q]).tolist()
    res = col.query(query_embeddings=emb, n_results=12)
    ids = (res.get("ids") or [[]])[0]
    print(json.dumps(ids))


if __name__ == "__main__":
    main()
