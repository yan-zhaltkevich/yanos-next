-- YanOS database (Cloudflare D1). Apply with: npx wrangler d1 execute yanos --remote --file schema.sql

-- People who signed in with Google. A Telegram account can be linked to one person.
CREATE TABLE IF NOT EXISTS users (
  uid        TEXT PRIMARY KEY,          -- Firebase Auth uid
  email      TEXT,
  name       TEXT,
  photo      TEXT,
  lang       TEXT,
  tg_id      INTEGER UNIQUE,            -- linked Telegram account (its private chat with the bot holds the files)
  tg_name    TEXT,
  created    INTEGER NOT NULL,
  seen       INTEGER NOT NULL,
  banned     INTEGER NOT NULL DEFAULT 0,
  ban_reason TEXT
);

-- One-time codes for linking Telegram: t.me/<bot>?start=<code>
CREATE TABLE IF NOT EXISTS link_codes (
  code TEXT PRIMARY KEY,
  uid  TEXT NOT NULL,
  exp  INTEGER NOT NULL
);

-- Drive and Music. The bytes live in Telegram (the person's chat with the bot); this is the index.
CREATE TABLE IF NOT EXISTS files (
  id        TEXT PRIMARY KEY,
  uid       TEXT NOT NULL,
  kind      TEXT NOT NULL,              -- 'drive' | 'music' | 'dir'
  name      TEXT NOT NULL,
  size      INTEGER NOT NULL DEFAULT 0,
  mime      TEXT,
  folder    TEXT NOT NULL DEFAULT '',   -- 'Photos/2026' (no leading or trailing slash)
  file_id   TEXT,
  unique_id TEXT,
  msg_id    INTEGER,                    -- the message in the person's chat with the bot, when there is one
  meta      TEXT,                       -- JSON: thumb, duration, title, performer, width, height
  created   INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS files_by_owner ON files (uid, kind, folder);
CREATE INDEX IF NOT EXISTS files_by_unique ON files (uid, unique_id);

-- Files from YanOS 1, waiting for their owner to link the same Telegram account.
CREATE TABLE IF NOT EXISTS legacy_files (
  id        TEXT PRIMARY KEY,
  tg_id     INTEGER NOT NULL,
  kind      TEXT NOT NULL,
  name      TEXT NOT NULL,
  size      INTEGER NOT NULL DEFAULT 0,
  mime      TEXT,
  folder    TEXT NOT NULL DEFAULT '',
  file_id   TEXT,
  unique_id TEXT,
  meta      TEXT,
  created   INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS legacy_by_tg ON legacy_files (tg_id);

-- Apps people uploaded. Their files are in KV under app/<slug>/<version>/<path>.
CREATE TABLE IF NOT EXISTS apps (
  slug     TEXT PRIMARY KEY,
  uid      TEXT NOT NULL,               -- who uploaded it
  name     TEXT NOT NULL,               -- JSON {"ru": "...", "en": "..."}
  descr    TEXT,                        -- JSON {"ru": "...", "en": "..."}
  icon     TEXT,                        -- an emoji, or a path inside the app
  color    TEXT,                        -- gradient name for the tile
  category TEXT NOT NULL DEFAULT 'apps',
  version  TEXT NOT NULL,               -- random; part of the address, so a private app's address can not be guessed
  size     INTEGER NOT NULL DEFAULT 0,
  nfiles   INTEGER NOT NULL DEFAULT 0,
  needs    TEXT,                        -- 'desktop' | 'phone' | NULL
  credits  TEXT,                        -- JSON {"by": "...", "license": "...", "source": "..."}
  audience TEXT,                        -- NULL = everyone; JSON {"tg": [ids], "uid": [uids]} = only these people
  hidden   INTEGER NOT NULL DEFAULT 0,
  created  INTEGER NOT NULL,
  updated  INTEGER NOT NULL,
  featured INTEGER NOT NULL DEFAULT 0,  -- picked by admin+ for the top of the App Store
  shots    TEXT,                        -- JSON ["shots/1.png", ...]: screenshots inside the app
  app_version TEXT                      -- the author's own version, from yanos.json
);

-- The apps a person added to their collection (shown first in the App Store and on Home).
CREATE TABLE IF NOT EXISTS collection (
  uid   TEXT NOT NULL,
  slug  TEXT NOT NULL,
  added INTEGER NOT NULL,
  PRIMARY KEY (uid, slug)
);

-- App uploads, to keep any one person from using up the day's storage writes.
CREATE TABLE IF NOT EXISTS upload_log (
  uid   TEXT NOT NULL,
  ts    INTEGER NOT NULL,
  files INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS upload_log_by_uid ON upload_log (uid, ts);

-- YanOS.storage for apps, per person and app.
CREATE TABLE IF NOT EXISTS app_data (
  uid   TEXT NOT NULL,
  app   TEXT NOT NULL,
  key   TEXT NOT NULL,
  value TEXT NOT NULL,
  PRIMARY KEY (uid, app, key)
);

