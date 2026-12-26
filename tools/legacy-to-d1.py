#!/usr/bin/env python3
"""Move the Drive, Music and Books index of YanOS 1 into YanOS 2.

YanOS 1 kept its index in core.db (SQLite) on the Raspberry Pi; the files themselves are in Telegram and stay there.
This writes SQL that fills the legacy_files table. Nothing is shown to anyone yet: when a person links the same
Telegram account in YanOS 2, the server moves their rows into their Drive (see importLegacy in worker/src/api.js).

    python3 tools/legacy-to-d1.py /path/to/core.db /path/to/legacy.sql
    cd worker && npx wrangler d1 execute yanos --remote --file /path/to/legacy.sql

The SQL holds file names and Telegram file ids: keep it out of git and delete it after the import.
"""
import json
import mimetypes
import sqlite3
import sys

mimetypes.add_type("application/x-fictionbook+xml", ".fb2")
mimetypes.add_type("application/epub+zip", ".epub")
mimetypes.add_type("audio/mp4", ".m4a")
mimetypes.add_type("audio/ogg", ".ogg")
mimetypes.add_type("audio/ogg", ".oga")
mimetypes.add_type("audio/flac", ".flac")
mimetypes.add_type("video/mp4", ".mp4")
mimetypes.add_type("image/webp", ".webp")
mimetypes.add_type("image/heic", ".heic")


def q(v):
    if v is None:
        return "NULL"
    if isinstance(v, int):
        return str(v)
    return "'" + str(v).replace("'", "''") + "'"


def main(db_path, out_path):
    db = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True)
    rows = db.execute("SELECT id, owner, kind, name, size, mime, folder, tg_file_id, tg_unique_id, meta, created_at FROM files ORDER BY created_at").fetchall()
    out, per_owner, kinds = [], {}, {}
    for fid, owner, kind, name, size, mime, folder, file_id, unique_id, meta, created in rows:
        if not file_id:
            continue
        kind = kind if kind in ("drive", "music", "books") else "drive"
        folder = (folder or "").strip("/")
        if folder.startswith("."):               # YanOS 1's reader kept its books in a hidden folder
            folder = "" if kind == "books" else "Books"
        if not mime:
            mime = mimetypes.guess_type(name)[0] or ("image/jpeg" if name.lower() == "photo.jpg" else "application/octet-stream")
        try:
            m = json.loads(meta or "{}")
        except ValueError:
            m = {}
        m = {k: v for k, v in m.items() if k in ("thumb", "duration", "title", "performer", "parts", "width", "height")}
        out.append("INSERT OR IGNORE INTO legacy_files (id, tg_id, kind, name, size, mime, folder, file_id, unique_id, meta, created) VALUES ("
                   + ", ".join(q(x) for x in (fid, int(owner), kind, name, int(size or 0), mime, folder, file_id, unique_id or None,
                                              json.dumps(m, ensure_ascii=False), int(created))) + ");")
        per_owner[owner] = per_owner.get(owner, 0) + 1
        kinds[kind] = kinds.get(kind, 0) + 1
    with open(out_path, "w", encoding="utf-8") as f:
        f.write("\n".join(out) + "\n")
    print(f"{len(out)} files for {len(per_owner)} people · " + ", ".join(f"{k}: {n}" for k, n in sorted(kinds.items())))


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
