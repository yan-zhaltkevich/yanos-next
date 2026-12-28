// YanOS API: a Cloudflare Worker.
//
// Who is calling: the YanOS app signs people in with Google (Firebase Auth) and sends the Firebase ID token as
// "Authorization: Bearer …". The token is checked here against Google's public keys; no session lives on the server.
// Drive and Music: the bytes live in Telegram, in the person's own chat with the bot. D1 keeps only the index.
// Apps: people upload a ZIP (unpacked in the browser); the files go to KV and are served by the apps worker (apps.js).
// Secrets (wrangler secret put): BOT_TOKEN, TG_SECRET (webhook header), URL_SECRET (signed download links),
// OWNER_TG (the Telegram id that gets admin+). Nothing secret is in this file.

import { typeOf } from "./types.js";

const MB = 1024 * 1024;
const UPLOAD_MAX = 50 * MB;          // Telegram Bot API: a bot can send files up to 50 MB
const APP_MAX = 40 * MB, APP_FILE_MAX = 25 * MB, APP_FILES_MAX = 600;
const DATA_VALUE_MAX = 256 * 1024, DATA_KEYS_MAX = 500;
const LINK_TTL = 15 * 60;            // seconds a Telegram link code lives
const URL_TTL = 6 * 3600;            // seconds a download link lives

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    try {
      if (url.pathname === "/tg/hook") return await telegramHook(request, env, ctx);
      if (url.pathname.startsWith("/dl/")) return await download(request, env, url, ctx);
      if (!url.pathname.startsWith("/v1/")) return new Response("YanOS API", { headers: { "content-type": "text/plain" } });
      const cors = corsHeaders(request, env);
      if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
      const res = await api(request, env, ctx, url);
      for (const [k, v] of Object.entries(cors)) res.headers.set(k, v);
      return res;
    } catch (e) {
      if (e instanceof HttpError) return withCors(json({ error: e.code }, e.status), request, env);
      console.log("error", e && e.stack || e);
      return withCors(json({ error: "failed" }, 500), request, env);
    }
  },
};

// ---------- small helpers -----------------------------------------------------------------------------

class HttpError extends Error { constructor(status, code) { super(code); this.status = status; this.code = code; } }
const fail = (status, code) => { throw new HttpError(status, code); };
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const now = () => Math.floor(Date.now() / 1000);
const enc = new TextEncoder();

function rand(n = 16) {
  const a = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const b = crypto.getRandomValues(new Uint8Array(n));
  return Array.from(b, (x) => a[x % a.length]).join("");
}

function corsHeaders(request, env) {
  const origin = request.headers.get("origin") || "";
  const allowed = (env.APP_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!allowed.includes(origin)) return { vary: "Origin" };
  return {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "access-control-allow-headers": "authorization, content-type, x-file-name, x-file-type",
    "access-control-max-age": "86400",
    vary: "Origin",
  };
}
function withCors(res, request, env) {
  for (const [k, v] of Object.entries(corsHeaders(request, env))) res.headers.set(k, v);
  return res;
}

function b64urlBytes(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  s += "=".repeat((4 - (s.length % 4)) % 4);
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}
function bytesB64url(b) {
  return btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
let HKEY = null, HKEY_FOR = null;
async function hmac(secret, text) {
  if (!HKEY || HKEY_FOR !== secret) { HKEY = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]); HKEY_FOR = secret; }
  return bytesB64url(await crypto.subtle.sign("HMAC", HKEY, enc.encode(text)));
}
async function signedUrl(env, origin, row, thumb) {
  const exp = (Math.floor(now() / 3600) + 1) * 3600 + URL_TTL;   // the same link for an hour, so the browser can cache it
  const s = await hmac(env.URL_SECRET, `${row.id}.${exp}.${thumb}`);
  const v = String((thumb ? parse(row.meta, {}).thumb : row.unique_id || row.file_id) || "").slice(-8);   // not signed: it only tells caches apart
  return `${origin}/dl/${row.id}/${encodeURIComponent(thumb ? "thumb.jpg" : row.name)}?e=${exp}&t=${thumb}&s=${s}${v ? "&v=" + encodeURIComponent(v) : ""}`;
}
function sameText(a, b) {          // compares without leaking where they differ
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
const parse = (s, fallback = null) => { try { return s ? JSON.parse(s) : fallback; } catch { return fallback; } };

// ---------- Firebase ID tokens ----------------------------------------------------------------------

let KEYS = null, KEYS_AT = 0;
async function googleKeys(force) {
  if (KEYS && !force && Date.now() - KEYS_AT < 3600 * 1000) return KEYS;
  const r = await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com");
  if (!r.ok) fail(503, "auth_unavailable");
  const { keys } = await r.json();
  const out = {};
  for (const k of keys) out[k.kid] = await crypto.subtle.importKey("jwk", k, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  KEYS = out; KEYS_AT = Date.now();
  return KEYS;
}

async function verifyIdToken(token, env) {
  const parts = (token || "").split(".");
  if (parts.length !== 3) return null;
  const head = parse(new TextDecoder().decode(b64urlBytes(parts[0])));
  const body = parse(new TextDecoder().decode(b64urlBytes(parts[1])));
  if (!head || !body || head.alg !== "RS256" || !head.kid) return null;
  let keys = await googleKeys(false);
  if (!keys[head.kid]) keys = await googleKeys(true);
  const key = keys[head.kid];
  if (!key) return null;
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64urlBytes(parts[2]), enc.encode(parts[0] + "." + parts[1]));
  if (!ok) return null;
  const t = now(), project = env.FIREBASE_PROJECT;
  if (body.aud !== project || body.iss !== `https://securetoken.google.com/${project}`) return null;
  if (!(body.exp > t) || !(body.iat <= t + 300) || !body.sub || typeof body.sub !== "string" || body.sub.length > 128) return null;
  if (!body.firebase || body.firebase.sign_in_provider !== "google.com") return null;   // YanOS accounts are Google accounts
  return body;
}

// The person behind the request, created on first sight. Returns null when the request carries no token.
async function person(request, env, { required = true } = {}) {
  const h = request.headers.get("authorization") || "";
  const claims = h.startsWith("Bearer ") ? await verifyIdToken(h.slice(7), env) : null;
  if (!claims) { if (required) fail(401, "sign_in"); return null; }
  let u = await env.DB.prepare("SELECT * FROM users WHERE uid = ?").bind(claims.sub).first();
  if (!u) {
    const t = now();
    u = { uid: claims.sub, email: claims.email || null, name: claims.name || null, photo: claims.picture || null, lang: null,
      tg_id: null, tg_name: null, created: t, seen: t, banned: 0, ban_reason: null };
    await env.DB.prepare("INSERT OR IGNORE INTO users (uid, email, name, photo, created, seen) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(u.uid, u.email, u.name, u.photo, t, t).run();
  }
  u.admin = !!(env.OWNER_TG && u.tg_id && String(u.tg_id) === String(env.OWNER_TG));
  u.claims = claims;
  return u;
}
const notBanned = (u) => { if (u.banned) fail(403, "banned"); return u; };

// ---------- Telegram ------------------------------------------------------------------------------

async function tg(env, method, body) {
  const r = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({ ok: false, description: "bad reply" }));
  if (!j.ok) { const e = new Error(j.description || "telegram"); e.tg = j.error_code || r.status; throw e; }
  return j.result;
}

// What a Telegram message carries, as one Drive file.
function fileFromMessage(m) {
  const when = new Date((m.date || now()) * 1000).toISOString().slice(0, 16).replace("T", " ").replace(":", "-");
  let o, name, mime, kind = "drive";
  const meta = {};
  if (m.audio) {
    o = m.audio; kind = "music"; mime = o.mime_type || "audio/mpeg";
    name = o.file_name || [o.performer, o.title].filter(Boolean).join(" - ") + ".mp3";
    if (o.title) meta.title = o.title;
    if (o.performer) meta.performer = o.performer;
  } else if (m.document) {
    o = m.document; mime = o.mime_type || "application/octet-stream"; name = o.file_name || `File ${when}`;
  } else if (m.video) {
    o = m.video; mime = o.mime_type || "video/mp4"; name = o.file_name || `Video ${when}.mp4`;
  } else if (m.photo && m.photo.length) {
    o = m.photo[m.photo.length - 1]; mime = "image/jpeg"; name = `Photo ${when}.jpg`;
    meta.thumb = m.photo[0].file_id;
  } else if (m.voice) {
    o = m.voice; mime = o.mime_type || "audio/ogg"; name = `Voice ${when}.ogg`;
  } else if (m.animation) {
    o = m.animation; mime = o.mime_type || "video/mp4"; name = o.file_name || `GIF ${when}.mp4`;
  } else if (m.video_note) {
    o = m.video_note; mime = "video/mp4"; name = `Video note ${when}.mp4`;
  } else return null;
  if (o.thumbnail && !meta.thumb) meta.thumb = o.thumbnail.file_id;
  if (o.duration) meta.duration = o.duration;
  if (o.width) { meta.width = o.width; meta.height = o.height; }
  return { kind, name: cleanName(name), mime, size: o.file_size || 0, file_id: o.file_id, unique_id: o.file_unique_id, msg_id: m.message_id, meta };
}

function cleanName(s) {
  s = String(s || "").replace(/[\u0000-\u001f\\/]+/g, " ").replace(/\s+/g, " ").trim();
  return (s || "file").slice(0, 200);
}
function folderOf(s) {   // "a/b/c": no empty parts, no "." or "..", no control characters
  return String(s || "").split("/").map((p) => p.replace(/[\u0000-\u001f\\]+/g, " ").trim()).filter((p) => p && p !== "." && p !== "..").join("/").slice(0, 500);
}

const T = {
  en: {
    confirm: (who) => `Link this Telegram to the YanOS account “${who}”?\n\nOnly press Link if you opened this link yourself from YanOS.`,
    link: "✅ Link", cancel: "Cancel", cancelled: "Cancelled. Nothing was linked.",
    linked: (n) => `Done, Telegram is linked to YanOS ✅\nSend files and music here, and they show up in Drive and Music.` + (n ? `\n\nFiles added to your Drive: ${n}.` : ""),
    expired: "This link has expired. Open YanOS → Settings → Telegram and link again.",
    hello: (app) => `This is the YanOS bot.\nOpen YanOS: ${app}\n\nSign in with Google and link Telegram in Settings. Then everything you send here lands in your Drive.`,
    saved: "✓ Saved to YanOS Drive", savedMusic: "✓ Added to YanOS Music",
    needLink: (app) => `To keep files, sign in to YanOS and link Telegram in Settings: ${app}`,
    banned: "YanOS is closed for this account.",
  },
  ru: {
    confirm: (who) => `Подключить этот Telegram к аккаунту YanOS «${who}»?\n\nНажимайте «Подключить», только если вы сами открыли эту ссылку в YanOS.`,
    link: "✅ Подключить", cancel: "Отмена", cancelled: "Отменено. Ничего не подключено.",
    linked: (n) => `Готово, Telegram подключён к YanOS ✅\nТеперь отправляйте сюда файлы и музыку, и они появятся в Диске и в Музыке.` + (n ? `\n\nВ ваш Диск добавлено файлов: ${n}.` : ""),
    expired: "Ссылка устарела. Откройте YanOS → Настройки → Telegram и подключите ещё раз.",
    hello: (app) => `Это бот YanOS.\nОткройте YanOS: ${app}\n\nВойдите через Google и подключите Telegram в Настройках. Тогда всё, что вы пришлёте сюда, попадёт в ваш Диск.`,
    saved: "✓ Сохранено в Диске YanOS", savedMusic: "✓ Добавлено в Музыку YanOS",
    needLink: (app) => `Чтобы сохранять файлы, войдите в YanOS и подключите Telegram в Настройках: ${app}`,
    banned: "Доступ к YanOS для этого аккаунта закрыт.",
  },
  uk: {
    confirm: (who) => `Підключити цей Telegram до акаунта YanOS «${who}»?\n\nНатискайте «Підключити», лише якщо ви самі відкрили це посилання в YanOS.`,
    link: "✅ Підключити", cancel: "Скасувати", cancelled: "Скасовано. Нічого не підключено.",
    linked: (n) => `Готово, Telegram підключено до YanOS ✅\nТепер надсилайте сюди файли й музику, і вони з’являться в Диску та Музиці.` + (n ? `\n\nДо вашого Диска додано файлів: ${n}.` : ""),
    expired: "Посилання застаріло. Відкрийте YanOS → Налаштування → Telegram і підключіть ще раз.",
    hello: (app) => `Це бот YanOS.\nВідкрийте YanOS: ${app}\n\nУвійдіть через Google і підключіть Telegram у Налаштуваннях. Тоді все, що ви надішлете сюди, потрапить у ваш Диск.`,
    saved: "✓ Збережено в Диску YanOS", savedMusic: "✓ Додано в Музику YanOS",
    needLink: (app) => `Щоб зберігати файли, увійдіть у YanOS і підключіть Telegram у Налаштуваннях: ${app}`,
    banned: "Доступ до YanOS для цього акаунта закрито.",
  },
  pl: {
    confirm: (who) => `Połączyć ten Telegram z kontem YanOS „${who}”?\n\nNaciśnij „Połącz” tylko wtedy, gdy ten link otwarto z Twojego YanOS.`,
    link: "✅ Połącz", cancel: "Anuluj", cancelled: "Anulowano. Nic nie zostało połączone.",
    linked: (n) => `Gotowe, Telegram jest połączony z YanOS ✅\nWysyłaj tu pliki i muzykę, a pojawią się w Dysku i Muzyce.` + (n ? `\n\nDodano plików do Twojego Dysku: ${n}.` : ""),
    expired: "Ten link wygasł. Otwórz YanOS → Ustawienia → Telegram i połącz ponownie.",
    hello: (app) => `To jest bot YanOS.\nOtwórz YanOS: ${app}\n\nZaloguj się przez Google i połącz Telegram w Ustawieniach. Wtedy wszystko, co tu wyślesz, trafi do Twojego Dysku.`,
    saved: "✓ Zapisano w Dysku YanOS", savedMusic: "✓ Dodano do Muzyki YanOS",
    needLink: (app) => `Aby zapisywać pliki, zaloguj się do YanOS i połącz Telegram w Ustawieniach: ${app}`,
    banned: "Dostęp do YanOS dla tego konta jest zamknięty.",
  },
  de: {
    confirm: (who) => `Dieses Telegram mit dem YanOS-Konto „${who}“ verbinden?\n\nTippe nur auf „Verbinden“, wenn du diesen Link selbst in YanOS geöffnet hast.`,
    link: "✅ Verbinden", cancel: "Abbrechen", cancelled: "Abgebrochen. Es wurde nichts verbunden.",
    linked: (n) => `Fertig, Telegram ist mit YanOS verbunden ✅\nSchick Dateien und Musik hierher, dann erscheinen sie in Drive und Musik.` + (n ? `\n\nZu deinem Drive hinzugefügte Dateien: ${n}.` : ""),
    expired: "Dieser Link ist abgelaufen. Öffne YanOS → Einstellungen → Telegram und verbinde erneut.",
    hello: (app) => `Das ist der YanOS-Bot.\nYanOS öffnen: ${app}\n\nMelde dich mit Google an und verbinde Telegram in den Einstellungen. Dann landet alles, was du hierher schickst, in deinem Drive.`,
    saved: "✓ In YanOS Drive gespeichert", savedMusic: "✓ Zu YanOS Musik hinzugefügt",
    needLink: (app) => `Um Dateien zu speichern, melde dich bei YanOS an und verbinde Telegram in den Einstellungen: ${app}`,
    banned: "YanOS ist für dieses Konto gesperrt.",
  },
  es: {
    confirm: (who) => `¿Vincular este Telegram con la cuenta de YanOS «${who}»?\n\nPulsa «Vincular» solo si abriste tú este enlace desde YanOS.`,
    link: "✅ Vincular", cancel: "Cancelar", cancelled: "Cancelado. No se ha vinculado nada.",
    linked: (n) => `Listo, Telegram está vinculado a YanOS ✅\nEnvía aquí archivos y música: aparecerán en Drive y Música.` + (n ? `\n\nArchivos añadidos a tu Drive: ${n}.` : ""),
    expired: "Este enlace ha caducado. Abre YanOS → Ajustes → Telegram y vincúlalo de nuevo.",
    hello: (app) => `Este es el bot de YanOS.\nAbre YanOS: ${app}\n\nInicia sesión con Google y vincula Telegram en Ajustes: así todo lo que envíes aquí irá a tu Drive.`,
    saved: "✓ Guardado en YanOS Drive", savedMusic: "✓ Añadido a YanOS Música",
    needLink: (app) => `Para guardar archivos, inicia sesión en YanOS y vincula Telegram en Ajustes: ${app}`,
    banned: "YanOS está cerrado para esta cuenta.",
  },
  zh: {
    confirm: (who) => `要将此 Telegram 关联到 YanOS 账户“${who}”吗？\n\n只有当这个链接是你自己在 YanOS 中打开的，才点“关联”。`,
    link: "✅ 关联", cancel: "取消", cancelled: "已取消，未关联任何账户。",
    linked: (n) => `完成，Telegram 已关联到 YanOS ✅\n把文件和音乐发到这里，它们会出现在云盘和音乐中。` + (n ? `\n\n已添加到你云盘的文件：${n} 个。` : ""),
    expired: "此链接已过期。请打开 YanOS → 设置 → Telegram 重新关联。",
    hello: (app) => `这是 YanOS 机器人。\n打开 YanOS：${app}\n\n用 Google 登录并在设置中关联 Telegram，之后你发到这里的所有内容都会进入你的云盘。`,
    saved: "✓ 已保存到 YanOS 云盘", savedMusic: "✓ 已添加到 YanOS 音乐",
    needLink: (app) => `要保存文件，请登录 YanOS 并在设置中关联 Telegram：${app}`,
    banned: "此账户已无法使用 YanOS。",
  },
};
const words = (lang) => {
  const l = String(lang || "").toLowerCase();
  if (/^(ru|be|kk)/.test(l)) return T.ru;
  for (const k of ["uk", "pl", "de", "es", "zh"]) if (l.startsWith(k)) return T[k];
  return T.en;
};
const maskEmail = (e) => { const [a, d] = String(e || "").split("@"); return a && d ? `${a[0]}•••@${d}` : ""; };

async function telegramHook(request, env, ctx) {
  if (request.method !== "POST" || !sameText(request.headers.get("x-telegram-bot-api-secret-token") || "", env.TG_SECRET || "-")) {
    return new Response("forbidden", { status: 403 });
  }
  const update = await request.json().catch(() => null);
  if (update && update.callback_query) return linkAnswer(env, update.callback_query);
  const m = update && update.message;
  if (!m || !m.from || !m.chat || m.chat.type !== "private") return new Response("ok");
  const w = words(m.from.language_code);
  const reply = (text) => tg(env, "sendMessage", { chat_id: m.chat.id, text, reply_to_message_id: m.message_id, allow_sending_without_reply: true, link_preview_options: { is_disabled: true } }).catch(() => {});
  const text = (m.text || "").trim();

  if (text.startsWith("/start")) {
    const code = text.split(/\s+/)[1];
    if (code && /^[A-Za-z0-9]{24}$/.test(code)) {
      // Ask first, and say which YanOS account it is: a link someone else made must not take over this Telegram.
      const row = await env.DB.prepare("SELECT l.uid, u.name, u.email, u.banned FROM link_codes l JOIN users u ON u.uid = l.uid WHERE l.code = ? AND l.exp > ?").bind(code, now()).first();
      if (!row) { await reply(w.expired); return new Response("ok"); }
      if (row.banned) { await reply(w.banned); return new Response("ok"); }
      const who = [row.name, maskEmail(row.email) && `(${maskEmail(row.email)})`].filter(Boolean).join(" ") || "Google";
      await tg(env, "sendMessage", { chat_id: m.chat.id, text: w.confirm(who),
        reply_markup: { inline_keyboard: [[{ text: w.link, callback_data: "link:" + code }, { text: w.cancel, callback_data: "nolink" }]] } }).catch(() => {});
      return new Response("ok");
    }
    await reply(w.hello(env.APP_URL));
    return new Response("ok");
  }

  const f = fileFromMessage(m);
  if (!f) { if (text) await reply(w.hello(env.APP_URL)); return new Response("ok"); }
  const u = await env.DB.prepare("SELECT uid, banned FROM users WHERE tg_id = ?").bind(m.from.id).first();
  if (!u) { await reply(w.needLink(env.APP_URL)); return new Response("ok"); }
  if (u.banned) { await reply(w.banned); return new Response("ok"); }
  const dup = await env.DB.prepare("SELECT id FROM files WHERE uid = ? AND unique_id = ? AND kind != 'dir'").bind(u.uid, f.unique_id).first();
  if (!dup) await addFile(env, u.uid, { ...f, folder: "" });
  await reply(f.kind === "music" ? w.savedMusic : w.saved);
  return new Response("ok");
}

// The Link / Cancel buttons under the question.
async function linkAnswer(env, q) {
  const w = words(q.from && q.from.language_code);
  const msg = q.message;
  const done = (text) => Promise.all([
    tg(env, "answerCallbackQuery", { callback_query_id: q.id }).catch(() => {}),
    msg ? tg(env, "editMessageText", { chat_id: msg.chat.id, message_id: msg.message_id, text }).catch(() => {}) : null,
  ]).then(() => new Response("ok"));
  if (!msg || msg.chat.type !== "private" || !q.from || msg.chat.id !== q.from.id) return done(w.cancelled);
  const data = String(q.data || "");
  if (!data.startsWith("link:")) return done(w.cancelled);
  const code = data.slice(5);
  const row = await env.DB.prepare("SELECT l.uid, u.banned FROM link_codes l JOIN users u ON u.uid = l.uid WHERE l.code = ? AND l.exp > ?").bind(code, now()).first();
  if (!row) return done(w.expired);
  if (row.banned) return done(w.banned);
  const f = q.from;
  const tgName = [f.first_name, f.last_name].filter(Boolean).join(" ").slice(0, 80) || f.username || "Telegram";
  await env.DB.batch([
    env.DB.prepare("DELETE FROM link_codes WHERE code = ? OR exp < ?").bind(code, now()),
    env.DB.prepare("UPDATE users SET tg_id = NULL, tg_name = NULL WHERE tg_id = ? AND uid != ?").bind(f.id, row.uid),
    env.DB.prepare("UPDATE users SET tg_id = ?, tg_name = ? WHERE uid = ?").bind(f.id, tgName, row.uid),
  ]);
  const moved = await importLegacy(env, row.uid, f.id);
  return done(w.linked(moved));
}

async function importLegacy(env, uid, tgId) {
  const r = await env.DB.batch([
    env.DB.prepare(`INSERT OR IGNORE INTO files (id, uid, kind, name, size, mime, folder, file_id, unique_id, msg_id, meta, created)
      SELECT id, ?, CASE WHEN kind = 'music' THEN 'music' ELSE 'drive' END, name, size, mime,
             CASE WHEN kind = 'books' THEN (CASE WHEN folder = '' THEN 'Books' ELSE 'Books/' || folder END) ELSE folder END,
             file_id, unique_id, NULL, meta, created
      FROM legacy_files WHERE tg_id = ?`).bind(uid, tgId),
    env.DB.prepare("DELETE FROM legacy_files WHERE tg_id = ?").bind(tgId),
  ]);
  return r[0].meta.changes || 0;
}

async function addFile(env, uid, f) {
  const id = rand(12);
  await env.DB.prepare(`INSERT INTO files (id, uid, kind, name, size, mime, folder, file_id, unique_id, msg_id, meta, created)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(id, uid, f.kind, f.name, f.size || 0, f.mime || null, f.folder || "", f.file_id || null, f.unique_id || null, f.msg_id || null,
      f.meta && Object.keys(f.meta).length ? JSON.stringify(f.meta) : null, now()).run();
  return id;
}

// ---------- the API --------------------------------------------------------------------------------

async function api(request, env, ctx, url) {
  const p = url.pathname.slice(4).replace(/\/+$/, "");   // after "/v1/"
  const seg = p.split("/");
  const M = request.method;

  if (p === "config" && M === "GET") return json({ bot: env.BOT_USERNAME, apps: env.APPS_ORIGIN });

  if (p === "me" && M === "GET") {
    const u = await person(request, env);
    const c = u.claims;
    const name = c.name || u.name, photo = c.picture || u.photo, email = c.email || u.email;
    await env.DB.prepare("UPDATE users SET seen = ?, name = ?, photo = ?, email = ? WHERE uid = ?").bind(now(), name, photo, email, u.uid).run();
    return json({ uid: u.uid, name, email, photo, lang: u.lang, tg: u.tg_id ? { name: u.tg_name } : null, admin: u.admin, banned: !!u.banned, bot: env.BOT_USERNAME });
  }
  if (p === "me" && M === "PATCH") {
    const u = notBanned(await person(request, env));
    const b = await request.json();
    const lang = typeof b.lang === "string" && /^[a-z]{2}$/.test(b.lang) ? b.lang : null;
    await env.DB.prepare("UPDATE users SET lang = ? WHERE uid = ?").bind(lang, u.uid).run();
    return json({ ok: true });
  }

  // ---- Telegram link
  if (p === "tg/link" && M === "POST") {
    const u = notBanned(await person(request, env));
    const code = rand(24);
    await env.DB.batch([
      env.DB.prepare("DELETE FROM link_codes WHERE uid = ? OR exp < ?").bind(u.uid, now()),
      env.DB.prepare("INSERT INTO link_codes (code, uid, exp) VALUES (?, ?, ?)").bind(code, u.uid, now() + LINK_TTL),
    ]);
    return json({ url: `https://t.me/${env.BOT_USERNAME}?start=${code}`, ttl: LINK_TTL });
  }
  if (p === "tg/link" && M === "DELETE") {
    const u = await person(request, env);
    await env.DB.prepare("UPDATE users SET tg_id = NULL, tg_name = NULL WHERE uid = ?").bind(u.uid).run();
    return json({ ok: true });
  }

  // ---- Drive and Music
  if (seg[0] === "drive" || seg[0] === "music") {
    const u = notBanned(await person(request, env));
    if (!u.tg_id) fail(409, "link_telegram");
    return drive(request, env, ctx, u, seg, M, url);
  }

  // ---- apps
  if (seg[0] === "apps") return apps(request, env, ctx, seg, M, url);

  // ---- admin+
  if (seg[0] === "admin") {
    const u = await person(request, env);
    if (!u.admin) fail(403, "not_admin");
    return admin(request, env, ctx, seg, M);
  }
  fail(404, "not_found");
}

async function drive(request, env, ctx, u, seg, M, url) {
  const DB = env.DB;
  const origin = new URL(request.url).origin;
  const view = (r) => {
    const meta = parse(r.meta, {});
    const split = partsOf(meta) != null;
    for (const k of ["parts", "chat", "inbox", "tg_only", "s"]) delete meta[k];
    return { id: r.id, kind: r.kind, name: r.name, size: r.size, mime: r.mime, folder: r.folder, created: r.created, meta, chat: !!r.msg_id, split };
  };
  const withThumbs = async (rows, max) => {
    const out = rows.map(view);
    let n = 0;
    for (let i = 0; i < out.length && n < max; i++) if (out[i].meta.thumb) { out[i].thumb = await signedUrl(env, origin, rows[i], 1); n++; }
    for (const o of out) delete o.meta.thumb;
    return out;
  };

  if (seg[0] === "music" && seg.length === 1 && M === "GET") {
    const { results } = await DB.prepare(`SELECT * FROM files WHERE uid = ? AND (kind = 'music' OR (kind = 'drive' AND mime LIKE 'audio/%'))
      ORDER BY created DESC LIMIT 5000`).bind(u.uid).all();
    return json({ tracks: await withThumbs(results, 400) });
  }

  if (seg.length === 1 && M === "GET") {                       // GET /drive?folder=…
    const folder = folderOf(url.searchParams.get("folder"));
    const q = (url.searchParams.get("q") || "").trim();
    const usage = await DB.prepare("SELECT COUNT(*) AS n, COALESCE(SUM(size), 0) AS size FROM files WHERE uid = ? AND kind != 'dir'").bind(u.uid).first();
    if (q) {
      const like = "%" + q.replace(/[\\%_]/g, (c) => "\\" + c) + "%";
      const { results } = await DB.prepare("SELECT * FROM files WHERE uid = ? AND kind != 'dir' AND name LIKE ? ESCAPE '\\' ORDER BY created DESC LIMIT 200").bind(u.uid, like).all();
      return json({ folder, q, folders: [], files: await withThumbs(results, 200), usage });
    }
    const { results } = await DB.prepare("SELECT * FROM files WHERE uid = ? AND kind IN ('drive', 'music') AND folder = ? ORDER BY created DESC LIMIT 3000").bind(u.uid, folder).all();
    const sub = await DB.prepare(`SELECT folder, COUNT(*) AS n FROM files WHERE uid = ? AND kind IN ('drive', 'music') AND folder LIKE ? ESCAPE '\\' GROUP BY folder`)
      .bind(u.uid, (folder ? folder.replace(/[\\%_]/g, (c) => "\\" + c) + "/" : "") + "_%").all();
    const dirs = await DB.prepare("SELECT name FROM files WHERE uid = ? AND kind = 'dir' AND folder = ?").bind(u.uid, folder).all();
    const counts = new Map();
    for (const r of sub.results) {
      const rest = folder ? r.folder.slice(folder.length + 1) : r.folder;
      const name = rest.split("/")[0];
      if (name) counts.set(name, (counts.get(name) || 0) + r.n);
    }
    for (const d of dirs.results) if (!counts.has(d.name)) counts.set(d.name, 0);
    const folders = [...counts].map(([name, n]) => ({ name, n })).sort((a, b) => a.name.localeCompare(b.name));
    return json({ folder, folders, files: await withThumbs(results, 300), usage });
  }

  if (seg[1] === "upload" && (M === "POST" || M === "PUT")) {
    const size = Number(request.headers.get("content-length") || -1);
    if (!(size > 0)) fail(411, "length_required");
    if (size > UPLOAD_MAX) fail(413, "too_big");
    let name = request.headers.get("x-file-name") || "file";
    try { name = decodeURIComponent(name); } catch { /* keep it as it came */ }
    name = cleanName(name);
    const mime = (request.headers.get("x-file-type") || "application/octet-stream").slice(0, 100).replace(/[^\w.+\-/]/g, "");
    const folder = folderOf(url.searchParams.get("folder"));
    const music = seg[0] === "music" || url.searchParams.get("kind") === "music";
    const asAudio = music && /^audio\/(mpeg|mp3|mp4|x-m4a|aac)$/.test(mime);
    const { thumb, body, size: fileSize } = await takeThumb(request, size);
    const msg = await sendStream(env, u.tg_id, asAudio ? "audio" : "document", name, mime, fileSize, body, asAudio ? thumb : null);
    const f = fileFromMessage(msg);
    if (!f) fail(502, "telegram");
    f.name = name; f.mime = mime || f.mime; f.folder = music ? "" : folder; f.kind = music ? "music" : "drive";
    const id = await addFile(env, u.uid, f);
    const row = await DB.prepare("SELECT * FROM files WHERE id = ?").bind(id).first();
    return json({ file: (await withThumbs([row], 1))[0] });
  }

  if (seg[1] === "folder" && M === "POST") {                   // create {folder, name}
    const b = await request.json();
    const parent = folderOf(b.folder), name = cleanName(b.name);
    await addFile(env, u.uid, { kind: "dir", name, folder: parent });
    return json({ ok: true });
  }
  if (seg[1] === "folder" && M === "PATCH") {                  // rename or move {from, to}
    const b = await request.json();
    const from = folderOf(b.from), to = folderOf(b.to);
    if (!from || !to || to === from || to.startsWith(from + "/")) fail(400, "bad_folder");
    const esc = from.replace(/[\\%_]/g, (c) => "\\" + c) + "/%";
    const fromParent = from.includes("/") ? from.slice(0, from.lastIndexOf("/")) : "", fromName = from.split("/").pop();
    const toParent = to.includes("/") ? to.slice(0, to.lastIndexOf("/")) : "", toName = to.split("/").pop();
    await DB.batch([
      DB.prepare("UPDATE files SET folder = ? || substr(folder, ?) WHERE uid = ? AND (folder = ? OR folder LIKE ? ESCAPE '\\')").bind(to, from.length + 1, u.uid, from, esc),
      DB.prepare("UPDATE files SET folder = ?, name = ? WHERE uid = ? AND kind = 'dir' AND folder = ? AND name = ?").bind(toParent, toName, u.uid, fromParent, fromName),
    ]);
    return json({ ok: true });
  }
  if (seg[1] === "folder" && M === "DELETE") {                 // only when empty
    const folder = folderOf(url.searchParams.get("folder"));
    if (!folder) fail(400, "bad_folder");
    const esc = folder.replace(/[\\%_]/g, (c) => "\\" + c) + "/%";
    const inside = await DB.prepare("SELECT COUNT(*) AS n FROM files WHERE uid = ? AND kind != 'dir' AND (folder = ? OR folder LIKE ? ESCAPE '\\')").bind(u.uid, folder, esc).first();
    if (inside.n) fail(409, "not_empty");
    const parent = folder.includes("/") ? folder.slice(0, folder.lastIndexOf("/")) : "";
    await DB.batch([
      DB.prepare("DELETE FROM files WHERE uid = ? AND kind = 'dir' AND (folder = ? OR folder LIKE ? ESCAPE '\\')").bind(u.uid, folder, esc),
      DB.prepare("DELETE FROM files WHERE uid = ? AND kind = 'dir' AND folder = ? AND name = ?").bind(u.uid, parent, folder.split("/").pop()),
    ]);
    return json({ ok: true });
  }

  // one file: /drive/<id>[/url|/send]
  const id = seg[1];
  if (!id) fail(404, "not_found");
  const row = await DB.prepare("SELECT * FROM files WHERE id = ? AND uid = ? AND kind != 'dir'").bind(id, u.uid).first();
  if (!row) fail(404, "not_found");

  if (seg[2] === "url" && M === "GET") {
    const thumb = url.searchParams.get("thumb") === "1" ? 1 : 0;
    if (thumb && !parse(row.meta, {}).thumb) fail(404, "no_thumb");
    return json({ url: await signedUrl(env, origin, row, thumb), big: !thumb && row.size > 20 * MB && !partsOf(parse(row.meta, {})) });
  }
  if (seg[2] === "content" && M === "PUT") {                   // new bytes for this file: it keeps its id, folder and date
    const size = Number(request.headers.get("content-length") || -1);
    if (!(size > 0)) fail(411, "length_required");
    if (size > UPLOAD_MAX) fail(413, "too_big");
    let name = request.headers.get("x-file-name");
    if (name) { try { name = decodeURIComponent(name); } catch { /* keep it as it came */ } name = cleanName(name); }
    name = name || row.name;
    const mime = (request.headers.get("x-file-type") || row.mime || "application/octet-stream").slice(0, 100).replace(/[^\w.+\-/]/g, "");
    const asAudio = row.kind === "music" && /^audio\/(mpeg|mp3|mp4|x-m4a|aac)$/.test(mime);
    const { thumb, body, size: fileSize } = await takeThumb(request, size);
    const msg = await sendStream(env, u.tg_id, asAudio ? "audio" : "document", name, mime, fileSize, body, asAudio ? thumb : null);
    const f = fileFromMessage(msg);
    if (!f) fail(502, "telegram");
    // What the new file says about itself (title, performer, duration, preview) replaces the old meta.
    await DB.prepare("UPDATE files SET name = ?, size = ?, mime = ?, file_id = ?, unique_id = ?, msg_id = ?, meta = ? WHERE id = ?")
      .bind(name, f.size || fileSize, mime || f.mime, f.file_id, f.unique_id, f.msg_id, Object.keys(f.meta).length ? JSON.stringify(f.meta) : null, row.id).run();
    if (row.msg_id) ctx.waitUntil(tg(env, "deleteMessage", { chat_id: u.tg_id, message_id: row.msg_id }).catch(() => {}));
    const fresh = await DB.prepare("SELECT * FROM files WHERE id = ?").bind(row.id).first();
    return json({ file: (await withThumbs([fresh], 1))[0] });
  }
  if (seg[2] === "send" && M === "POST") {                     // the bot puts the file into the person's chat
    if (partsOf(parse(row.meta, {}))) fail(409, "split_file");  // imported files over 20 MB are kept in 19 MB pieces: they can only be downloaded whole
    const music = row.kind === "music" && !/ogg/.test(row.mime || "");
    const r = await tg(env, music ? "sendAudio" : "sendDocument", { chat_id: u.tg_id, [music ? "audio" : "document"]: row.file_id, disable_notification: false });
    await DB.prepare("UPDATE files SET msg_id = ? WHERE id = ?").bind(r.message_id, row.id).run();
    return json({ ok: true });
  }
  if (seg.length === 2 && M === "PATCH") {
    const b = await request.json();
    const name = b.name != null ? cleanName(b.name) : row.name;
    const folder = b.folder != null ? folderOf(b.folder) : row.folder;
    const kind = b.kind === "music" || b.kind === "drive" ? b.kind : row.kind;
    await DB.prepare("UPDATE files SET name = ?, folder = ?, kind = ? WHERE id = ?").bind(name, folder, kind, row.id).run();
    return json({ ok: true });
  }
  if (seg.length === 2 && M === "DELETE") {
    await DB.prepare("DELETE FROM files WHERE id = ?").bind(row.id).run();
    if (row.msg_id) ctx.waitUntil(tg(env, "deleteMessage", { chat_id: u.tg_id, message_id: row.msg_id }).catch(() => {}));
    return json({ ok: true });
  }
  fail(404, "not_found");
}

// Sends a file to Telegram without holding it in memory: the browser's upload flows straight through.
// [thumb] (a small JPEG) becomes the file's preview in Telegram and YanOS: Telegram does not make one from a song's cover.
async function sendStream(env, chatId, field, name, mime, size, body, thumb = null) {
  const boundary = "yanos" + rand(20);
  const safe = name.replace(/["\r\n]/g, "_");
  const part = (k, v) => `--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`;
  const cover = thumb
    ? concat(enc.encode(part("thumbnail", "attach://cover") + `--${boundary}\r\nContent-Disposition: form-data; name="cover"; filename="cover.jpg"\r\nContent-Type: image/jpeg\r\n\r\n`), thumb, enc.encode("\r\n"))
    : new Uint8Array(0);
  const head = concat(
    enc.encode(part("chat_id", String(chatId)) + part("disable_notification", "true") + (field === "document" ? part("disable_content_type_detection", "true") : "")),
    cover,
    enc.encode(`--${boundary}\r\nContent-Disposition: form-data; name="${field}"; filename="${safe}"\r\nContent-Type: ${mime || "application/octet-stream"}\r\n\r\n`),
  );
  const tail = enc.encode(`\r\n--${boundary}--\r\n`);
  const { readable, writable } = new FixedLengthStream(head.length + size + tail.length);
  const pump = (async () => {
    const w = writable.getWriter();
    await w.write(head);
    const r = body.getReader();
    for (;;) { const { done, value } = await r.read(); if (done) break; await w.write(value); }
    await w.write(tail);
    await w.close();
  })();
  const method = field === "audio" ? "sendAudio" : "sendDocument";
  const [res] = await Promise.all([
    fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, { method: "POST", headers: { "content-type": `multipart/form-data; boundary=${boundary}` }, body: readable }),
    pump.catch(() => {}),
  ]);
  const j = await res.json().catch(() => ({ ok: false }));
  if (!j.ok) fail(502, j.error_code === 413 ? "too_big" : "telegram");
  return j.result;
}

// The app may put a cover in front of the file: x-thumb-size bytes of JPEG (at most 200 KB, as Telegram wants),
// then the file itself. Returns the cover, the rest of the body, and the file's own size.
async function takeThumb(request, size) {
  const n = Number(request.headers.get("x-thumb-size") || 0);
  if (!n) return { thumb: null, body: request.body, size };
  if (!Number.isInteger(n) || n < 4 || n > 200 * 1024 || n >= size) fail(400, "bad_thumb");
  const reader = request.body.getReader();
  const thumb = new Uint8Array(n);
  let got = 0, rest = null;
  while (got < n) {
    const { done, value } = await reader.read();
    if (done) fail(400, "bad_thumb");
    const take = Math.min(n - got, value.length);
    thumb.set(value.subarray(0, take), got);
    got += take;
    if (take < value.length) rest = value.subarray(take);
  }
  const isJpeg = thumb[0] === 0xff && thumb[1] === 0xd8;
  const body = new ReadableStream({
    start(c) { if (rest) c.enqueue(rest); },
    async pull(c) { const { done, value } = await reader.read(); if (done) c.close(); else c.enqueue(value); },
    cancel(why) { return reader.cancel(why); },
  });
  return { thumb: isJpeg ? thumb : null, body, size: size - n };
}
function concat(...parts) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

// Download a Drive file through a signed link: /dl/<id>/<name>?e=<expires>&t=<thumb>&s=<signature>
const PATHS = new Map();
const PART = 19 * MB;                                            // imported files over 20 MB are stored as pieces of this size
const partsOf = (meta) => (Array.isArray(meta.parts) && meta.parts.length > 1 ? meta.parts : null);
async function filePath(env, fileId) {
  let path = PATHS.get(fileId);
  if (!path || path.at < Date.now() - 50 * 60 * 1000) {
    const f = await tg(env, "getFile", { file_id: fileId });
    path = { p: f.file_path, at: Date.now() };
    PATHS.set(fileId, path);
    if (PATHS.size > 500) PATHS.delete(PATHS.keys().next().value);
  }
  return path.p;
}
function fileHeaders(row, url, type) {
  const h = new Headers();
  h.set("content-type", type);
  const disp = url.searchParams.get("dl") === "1" ? "attachment" : "inline";
  h.set("content-disposition", `${disp}; filename*=UTF-8''${encodeURIComponent(row.name)}`);
  h.set("cache-control", "private, max-age=3600");
  h.set("x-content-type-options", "nosniff");
  h.set("content-security-policy", "default-src 'none'; img-src 'self' data:; media-src 'self'; style-src 'unsafe-inline'; sandbox");
  h.set("access-control-allow-origin", "*");
  h.set("accept-ranges", "bytes");
  return h;
}
// A file in pieces: a range request gets the part of it inside one piece (players ask again for the rest);
// a whole download gets every piece, one after another, as one file.
async function downloadParts(request, env, url, ctx, row, parts) {
  const size = row.size;
  const h = fileHeaders(row, url, row.mime || "application/octet-stream");
  const m = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") || "");
  if (m && (m[1] || m[2])) {
    let start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
    let end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
    if (start >= size || start > end) return new Response(null, { status: 416, headers: { "content-range": `bytes */${size}` } });
    const i = Math.floor(start / PART);
    end = Math.min(end, (i + 1) * PART - 1);
    const up = await fetch(`https://api.telegram.org/file/bot${env.BOT_TOKEN}/${await filePath(env, parts[i])}`, { headers: { range: `bytes=${start - i * PART}-${end - i * PART}` } });
    if (!up.ok) return new Response("Telegram did not give the file", { status: 502 });
    h.set("content-range", `bytes ${start}-${end}/${size}`);
    h.set("content-length", String(end - start + 1));
    return new Response(up.body, { status: 206, headers: h });
  }
  const paths = [];
  for (const p of parts) paths.push(await filePath(env, p));
  const { readable, writable } = new FixedLengthStream(size);
  ctx.waitUntil((async () => {
    for (const p of paths) {
      const up = await fetch(`https://api.telegram.org/file/bot${env.BOT_TOKEN}/${p}`);
      if (!up.ok) throw new Error("telegram " + up.status);
      await up.body.pipeTo(writable, { preventClose: true });
    }
    await writable.close();
  })().catch((e) => writable.abort(e).catch(() => {})));
  h.set("content-length", String(size));
  return new Response(readable, { status: 200, headers: h });
}
async function download(request, env, url, ctx) {
  const id = url.pathname.split("/")[2] || "";
  const e = Number(url.searchParams.get("e")), t = url.searchParams.get("t") === "1" ? 1 : 0, s = url.searchParams.get("s") || "";
  if (!(e > now()) || !sameText(s, await hmac(env.URL_SECRET, `${id}.${e}.${t}`))) return new Response("link expired", { status: 403 });
  const row = await env.DB.prepare("SELECT * FROM files WHERE id = ?").bind(id).first();
  if (!row) return new Response("not found", { status: 404 });
  const meta = parse(row.meta, {});
  const parts = t ? null : partsOf(meta);
  try {
    if (parts) return await downloadParts(request, env, url, ctx, row, parts);
    const path = await filePath(env, t ? meta.thumb : row.file_id);
    const range = request.headers.get("range");
    const up = await fetch(`https://api.telegram.org/file/bot${env.BOT_TOKEN}/${path}`, { headers: range ? { range } : {} });
    if (!up.ok && up.status !== 206) return new Response("Telegram did not give the file", { status: 502 });
    const h = fileHeaders(row, url, t ? "image/jpeg" : row.mime || "application/octet-stream");
    for (const k of ["content-length", "content-range"]) if (up.headers.get(k)) h.set(k, up.headers.get(k));
    return new Response(up.body, { status: up.status, headers: h });
  } catch (err) {
    const big = /too big/i.test(err.message);
    return new Response(big ? "This file is larger than 20 MB. Open it in Telegram." : "Telegram did not give the file", { status: big ? 413 : 502 });
  }
}

// ---------- apps ------------------------------------------------------------------------------------

const SLUG = /^[a-z0-9][a-z0-9-]{1,30}[a-z0-9]$/;
const RESERVED = new Set(["admin", "api", "app", "apps", "yanos", "drive", "music", "settings", "system", "_yanos", "www", "static"]);
const CATEGORIES = new Set(["apps", "create", "work", "dev", "games", "life"]);

function appView(r, env, u, saved) {
  return {
    slug: r.slug, name: parse(r.name, {}), descr: parse(r.descr, {}), icon: r.icon, color: r.color, category: r.category,
    url: `${env.APPS_ORIGIN}/a/${r.slug}/${r.version}/`, needs: r.needs, credits: parse(r.credits), size: r.size,
    created: r.created, updated: r.updated, mine: !!(u && u.uid === r.uid), private: !!r.audience, hidden: !!r.hidden,
    featured: !!r.featured, shots: parse(r.shots, []), appVersion: r.app_version || null, saved: !!(saved && saved.has(r.slug)),
  };
}
function canSee(r, u) {
  if (!r.audience) return true;
  if (!u) return false;
  if (u.admin || u.uid === r.uid) return true;
  const a = parse(r.audience, {});
  return (a.uid || []).includes(u.uid) || (u.tg_id != null && (a.tg || []).map(String).includes(String(u.tg_id)));
}

async function apps(request, env, ctx, seg, M, url) {
  const DB = env.DB;
  if (seg.length === 1 && M === "GET") {                       // the App Store: only for people who signed in
    const u = notBanned(await person(request, env));
    const [all, mine] = await DB.batch([
      DB.prepare("SELECT * FROM apps WHERE hidden = 0 ORDER BY updated DESC"),
      DB.prepare("SELECT slug FROM collection WHERE uid = ? ORDER BY added DESC").bind(u.uid),
    ]);
    const saved = new Set(mine.results.map((r) => r.slug));
    return json({ apps: all.results.filter((r) => canSee(r, u)).map((r) => appView(r, env, u, saved)), collection: [...saved] });
  }
  if (seg.length === 1 && M === "POST") return uploadApp(request, env, ctx);

  const slug = seg[1];
  if (!SLUG.test(slug || "")) fail(404, "not_found");
  const u = await person(request, env);
  const row = await DB.prepare("SELECT * FROM apps WHERE slug = ?").bind(slug).first();
  if (!row || !canSee(row, u) || (row.hidden && !u.admin && u.uid !== row.uid)) fail(404, "not_found");

  if (seg.length === 2 && M === "DELETE") {
    if (u.uid !== row.uid && !u.admin) fail(403, "not_yours");
    await DB.batch([
      DB.prepare("DELETE FROM apps WHERE slug = ?").bind(slug),
      DB.prepare("DELETE FROM collection WHERE slug = ?").bind(slug),
      DB.prepare("DELETE FROM app_data WHERE app = ?").bind(slug),
    ]);
    ctx.waitUntil(dropFiles(env, `app/${slug}/`));
    return json({ ok: true });
  }

  // My collection: /apps/<slug>/collection
  if (seg[2] === "collection" && seg.length === 3) {
    notBanned(u);
    if (M === "PUT") {
      const n = await DB.prepare("SELECT COUNT(*) AS n FROM collection WHERE uid = ?").bind(u.uid).first();
      if (n.n >= 300) fail(413, "too_many_apps");
      await DB.prepare("INSERT OR IGNORE INTO collection (uid, slug, added) VALUES (?, ?, ?)").bind(u.uid, slug, now()).run();
      return json({ ok: true });
    }
    if (M === "DELETE") {
      await DB.prepare("DELETE FROM collection WHERE uid = ? AND slug = ?").bind(u.uid, slug).run();
      return json({ ok: true });
    }
  }

  // YanOS.storage: /apps/<slug>/data/<key>
  if (seg[2] === "data" && seg[3]) {
    notBanned(u);
    const key = decodeURIComponent(seg.slice(3).join("/")).slice(0, 200);
    if (M === "GET") {
      const r = await DB.prepare("SELECT value FROM app_data WHERE uid = ? AND app = ? AND key = ?").bind(u.uid, slug, key).first();
      return json({ value: r ? parse(r.value) : null });
    }
    if (M === "PUT") {
      const text = await request.text();
      if (text.length > DATA_VALUE_MAX) fail(413, "too_big");
      const value = parse(text, undefined);
      if (value === undefined) fail(400, "bad_json");
      if (value === null) {
        await DB.prepare("DELETE FROM app_data WHERE uid = ? AND app = ? AND key = ?").bind(u.uid, slug, key).run();
        return json({ ok: true });
      }
      const n = await DB.prepare("SELECT COUNT(*) AS n FROM app_data WHERE uid = ? AND app = ?").bind(u.uid, slug).first();
      if (n.n >= DATA_KEYS_MAX) {
        const has = await DB.prepare("SELECT 1 FROM app_data WHERE uid = ? AND app = ? AND key = ?").bind(u.uid, slug, key).first();
        if (!has) fail(413, "too_many_keys");
      }
      await DB.prepare("INSERT INTO app_data (uid, app, key, value) VALUES (?, ?, ?, ?) ON CONFLICT (uid, app, key) DO UPDATE SET value = excluded.value")
        .bind(u.uid, slug, key, text).run();
      return json({ ok: true });
    }
  }

  fail(404, "not_found");
}

// Upload: one body = [4 bytes: header length][header JSON][the files one after another].
// The ZIP is unpacked in the browser, so the worker only cuts the body into files.
async function uploadApp(request, env, ctx) {
  const u = notBanned(await person(request, env));
  const len = Number(request.headers.get("content-length") || 0);
  if (!(len > 4) || len > APP_MAX + 1 * MB) fail(413, "too_big");
  const buf = await request.arrayBuffer();
  const hl = new DataView(buf).getUint32(0);
  if (hl > 512 * 1024 || hl + 4 > buf.byteLength) fail(400, "bad_bundle");
  const h = parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl)));
  if (!h || !Array.isArray(h.files)) fail(400, "bad_bundle");
  const slug = String(h.slug || "").toLowerCase();
  if (!SLUG.test(slug) || RESERVED.has(slug)) fail(400, "bad_slug");
  if (h.files.length < 1 || h.files.length > APP_FILES_MAX) fail(400, "too_many_files");

  const old = await env.DB.prepare("SELECT * FROM apps WHERE slug = ?").bind(slug).first();
  if (old && old.uid !== u.uid && !u.admin) fail(409, "slug_taken");
  if (!u.admin) {                                              // every file is a storage write: share the day fairly
    const day = await env.DB.prepare("SELECT COUNT(*) AS n, COALESCE(SUM(files), 0) AS files FROM upload_log WHERE uid = ? AND ts > ?").bind(u.uid, now() - 86400).first();
    if (day.n >= 8 || day.files + h.files.length > 800) fail(429, "upload_limit");
  }

  let off = 4 + hl, total = 0;
  const files = [];
  for (const f of h.files) {
    const path = String(f.path || "");
    const size = Number(f.size);
    if (!/^[\w\-. ()@+,~[\]]+(\/[\w\-. ()@+,~[\]]+)*$/.test(path) || path.split("/").some((s) => s === "." || s === "..") || path.length > 300) fail(400, "bad_path");
    if (!(size >= 0) || size > APP_FILE_MAX) fail(413, "file_too_big");
    if (off + size > buf.byteLength) fail(400, "bad_bundle");
    files.push({ path, type: String(f.type || "").slice(0, 100), data: buf.slice(off, off + size) });
    off += size; total += size;
  }
  if (total > APP_MAX) fail(413, "too_big");
  if (!files.some((f) => f.path === "index.html")) fail(400, "no_index");

  const version = rand(16).toLowerCase();
  for (const f of files) {
    await env.FILES.put(`app/${slug}/${version}/${f.path}`, f.data, { metadata: { type: f.type || typeOf(f.path) } });
  }
  const t = now();
  const text = (v, max) => { const o = {}; if (v && typeof v === "object") for (const [k, s] of Object.entries(v)) if (/^[a-z]{2}$/.test(k) && typeof s === "string") o[k] = s.slice(0, max); return JSON.stringify(o); };
  const name = text(h.name, 60), descr = text(h.descr, 300);
  if (name === "{}") fail(400, "no_name");
  const icon = typeof h.icon === "string" ? h.icon.slice(0, 200) : null;
  const color = typeof h.color === "string" && /^[a-z]{2,12}$/.test(h.color) ? h.color : "blue";
  const category = CATEGORIES.has(h.category) ? h.category : "apps";
  const needs = h.needs === "desktop" || h.needs === "phone" ? h.needs : null;
  const credits = h.credits && typeof h.credits === "object" ? JSON.stringify({ by: String(h.credits.by || "").slice(0, 100), license: String(h.credits.license || "").slice(0, 40), source: String(h.credits.source || "").slice(0, 300) }) : null;
  const paths = new Set(files.map((f) => f.path));
  const shots = Array.isArray(h.shots) ? h.shots.map(String).filter((x) => paths.has(x) && /\.(png|jpe?g|webp|gif|avif)$/i.test(x)).slice(0, 6) : [];
  const appVersion = typeof h.appVersion === "string" ? h.appVersion.slice(0, 20) : null;
  await env.DB.prepare(`INSERT INTO apps (slug, uid, name, descr, icon, color, category, version, size, nfiles, needs, credits, audience, hidden, created, updated, shots, app_version)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 0, ?, ?, ?, ?)
    ON CONFLICT (slug) DO UPDATE SET name = excluded.name, descr = excluded.descr, icon = excluded.icon, color = excluded.color,
      category = excluded.category, version = excluded.version, size = excluded.size, nfiles = excluded.nfiles, needs = excluded.needs,
      credits = excluded.credits, updated = excluded.updated, shots = excluded.shots, app_version = excluded.app_version`)
    .bind(slug, old ? old.uid : u.uid, name, descr, icon, color, category, version, total, files.length, needs, credits, t, t, shots.length ? JSON.stringify(shots) : null, appVersion).run();
  await env.DB.batch([
    env.DB.prepare("INSERT INTO upload_log (uid, ts, files) VALUES (?, ?, ?)").bind(u.uid, t, files.length),
    env.DB.prepare("DELETE FROM upload_log WHERE ts < ?").bind(t - 7 * 86400),
  ]);
  if (old) ctx.waitUntil(dropFiles(env, `app/${slug}/${old.version}/`));
  const row = await env.DB.prepare("SELECT * FROM apps WHERE slug = ?").bind(slug).first();
  return json({ app: appView(row, env, u) });
}

async function dropFiles(env, prefix) {
  let cursor;
  do {
    const r = await env.FILES.list({ prefix, cursor });
    for (const k of r.keys) await env.FILES.delete(k.name);
    cursor = r.list_complete ? null : r.cursor;
  } while (cursor);
}


// ---------- admin+ --------------------------------------------------------------------------------

async function admin(request, env, ctx, seg, M) {
  const DB = env.DB;
  if (seg[1] === "users" && seg.length === 2 && M === "GET") {
    const { results } = await DB.prepare(`SELECT u.uid, u.email, u.name, u.photo, u.tg_name, u.tg_id IS NOT NULL AS tg, u.created, u.seen, u.banned, u.ban_reason,
      (SELECT COUNT(*) FROM files f WHERE f.uid = u.uid AND f.kind != 'dir') AS files,
      (SELECT COUNT(*) FROM apps a WHERE a.uid = u.uid) AS apps
      FROM users u ORDER BY u.seen DESC LIMIT 1000`).all();
    return json({ users: results.map((r) => ({ ...r, tg: !!r.tg, banned: !!r.banned })) });
  }
  if (seg[1] === "users" && seg[2] && M === "PATCH") {
    const b = await request.json();
    const target = await DB.prepare("SELECT uid, tg_id FROM users WHERE uid = ?").bind(seg[2]).first();
    if (!target) fail(404, "not_found");
    if (String(target.tg_id) === String(env.OWNER_TG)) fail(400, "not_yourself");
    await DB.prepare("UPDATE users SET banned = ?, ban_reason = ? WHERE uid = ?").bind(b.banned ? 1 : 0, b.banned ? String(b.reason || "").slice(0, 200) : null, seg[2]).run();
    return json({ ok: true });
  }
  if (seg[1] === "apps" && seg.length === 2 && M === "GET") {
    const { results } = await DB.prepare(`SELECT a.*, u.name AS by_name, u.email AS by_email FROM apps a LEFT JOIN users u ON u.uid = a.uid ORDER BY a.updated DESC`).all();
    return json({ apps: results.map((r) => ({ ...appView(r, env, null), by: r.by_name || r.by_email || "", audience: parse(r.audience) })) });
  }
  if (seg[1] === "apps" && seg[2] && M === "PATCH") {
    const b = await request.json();
    const row = await DB.prepare("SELECT slug FROM apps WHERE slug = ?").bind(seg[2]).first();
    if (!row) fail(404, "not_found");
    if (b.hidden != null) await DB.prepare("UPDATE apps SET hidden = ? WHERE slug = ?").bind(b.hidden ? 1 : 0, row.slug).run();
    if (b.featured != null) await DB.prepare("UPDATE apps SET featured = ? WHERE slug = ?").bind(b.featured ? 1 : 0, row.slug).run();
    if (b.audience !== undefined) {
      const a = b.audience && typeof b.audience === "object"
        ? JSON.stringify({ tg: (b.audience.tg || []).map(Number).filter(Number.isFinite).slice(0, 100), uid: (b.audience.uid || []).map(String).slice(0, 100) })
        : null;
      await DB.prepare("UPDATE apps SET audience = ? WHERE slug = ?").bind(a, row.slug).run();
    }
    return json({ ok: true });
  }
  fail(404, "not_found");
}
