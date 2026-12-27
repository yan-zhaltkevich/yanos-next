#!/usr/bin/env node
// Pre-install an app from a folder, without the web upload (for the person who runs YanOS, with wrangler access).
// It writes two files into <out>: kv.json (the app's files, for `wrangler kv bulk put`) and app.sql (its row in D1).
//
//   node tools/seed-app.mjs <app folder> <out folder> [--private-tg 123,456] [--owner <uid>] [--featured]
//   cd worker
//   npx wrangler kv bulk put --binding FILES --remote <out>/kv.json
//   npx wrangler d1 execute yanos --remote --file <out>/app.sql
//
// The folder needs index.html and should have yanos.json (id, name, description, icon, category, needs, credits, version, screenshots).
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { typeOf } from "../worker/src/types.js";

const [dir, out, ...rest] = process.argv.slice(2);
if (!dir || !out) { console.error("usage: node tools/seed-app.mjs <app folder> <out folder> [--private-tg ids] [--owner uid]"); process.exit(1); }
const opt = (k) => { const i = rest.indexOf(k); return i >= 0 ? rest[i + 1] : null; };
const SKIP = /(^|\/)(\.[^/]*|__MACOSX|Thumbs\.db|[^/]*\.md)$/i;

const files = [];
(function walk(d, rel) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const r = rel ? rel + "/" + e.name : e.name;
    if (SKIP.test(r)) continue;
    if (e.isDirectory()) walk(path.join(d, e.name), r);
    else files.push({ path: r, data: fs.readFileSync(path.join(d, e.name)) });
  }
})(dir, "");
if (!files.some((f) => f.path === "index.html")) { console.error("no index.html in", dir); process.exit(1); }

const man = files.some((f) => f.path === "yanos.json") ? JSON.parse(fs.readFileSync(path.join(dir, "yanos.json"), "utf8")) : {};
const slug = String(man.id || path.basename(dir)).toLowerCase();
if (!/^[a-z0-9][a-z0-9-]{1,30}[a-z0-9]$/.test(slug)) { console.error("bad id:", slug); process.exit(1); }
const pick = (o, max) => { const r = {}; for (const [k, v] of Object.entries(typeof o === "string" ? { en: o, ru: o } : o || {})) if (/^[a-z]{2}$/.test(k) && typeof v === "string") r[k] = v.slice(0, max); return r; };
const name = pick(man.name || man.title, 60), descr = pick(man.description, 300);
const iconFile = ["icon.svg", "icon.png", "icon.webp"].find((n) => files.some((f) => f.path === n));
const credits = typeof man.credits === "string" ? { by: man.credits.slice(0, 100), license: "", source: "" } : man.credits || null;
const needs = man.needs === "desktop" || man.needs === "phone" ? man.needs : null;
const tg = (opt("--private-tg") || "").split(",").map(Number).filter((n) => n > 0);
const paths = new Set(files.map((f) => f.path));
const shots = Array.isArray(man.screenshots) ? man.screenshots.map(String).filter((x) => paths.has(x) && /\.(png|jpe?g|webp|gif|avif)$/i.test(x)).slice(0, 6) : [];
const appVersion = typeof man.version === "string" ? man.version.slice(0, 20) : null;
const featured = rest.includes("--featured") ? 1 : 0;

const A = "abcdefghijkmnopqrstuvwxyz23456789";
const version = Array.from(crypto.randomBytes(16), (b) => A[b % A.length]).join("");
const kv = files.map((f) => ({ key: `app/${slug}/${version}/${f.path}`, value: f.data.toString("base64"), base64: true, metadata: { type: typeOf(f.path) } }));
const size = files.reduce((s, f) => s + f.data.length, 0);
const q = (v) => (v == null ? "NULL" : typeof v === "number" ? String(v) : "'" + String(v).replace(/'/g, "''") + "'");
const t = Math.floor(Date.now() / 1000);
const row = [slug, opt("--owner") || "yanos", JSON.stringify(name), JSON.stringify(descr), iconFile || (typeof man.icon === "string" ? man.icon : null),
  man.color || "blue", man.category || "apps", version, size, files.length, needs, credits ? JSON.stringify(credits) : null,
  tg.length ? JSON.stringify({ tg, uid: [] }) : null, 0, t, t, shots.length ? JSON.stringify(shots) : null, appVersion, featured];
const sql = `INSERT INTO apps (slug, uid, name, descr, icon, color, category, version, size, nfiles, needs, credits, audience, hidden, created, updated, shots, app_version, featured)
VALUES (${row.map(q).join(", ")})
ON CONFLICT (slug) DO UPDATE SET name = excluded.name, descr = excluded.descr, icon = excluded.icon, color = excluded.color, category = excluded.category,
  version = excluded.version, size = excluded.size, nfiles = excluded.nfiles, needs = excluded.needs, credits = excluded.credits, audience = excluded.audience, updated = excluded.updated,
  shots = excluded.shots, app_version = excluded.app_version, featured = MAX(apps.featured, excluded.featured);
`;
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "kv.json"), JSON.stringify(kv));
fs.writeFileSync(path.join(out, "app.sql"), sql);
console.log(`${slug}: ${files.length} files, ${(size / 1048576).toFixed(1)} MB, version ${version}${tg.length ? ", private" : ""}`);
console.log(`URL path: /a/${slug}/${version}/`);
