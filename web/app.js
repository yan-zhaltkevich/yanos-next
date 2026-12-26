// YanOS — the app. Plain JavaScript, no build step.
// Sign-in: Google through Firebase Auth. Everything else goes to the YanOS API (worker/src/api.js) with the
// Firebase ID token. Drive and Music keep their files in Telegram; apps run in a sealed frame on another address.
import { STR } from "./i18n.js";

const CFG = {
  firebase: {
    apiKey: "AIzaSyDamXA7n6E4HM49daX11tFQ-8fAmP8MMXQ",   // a public key: it names the project, it grants nothing
    authDomain: "yanos-app.firebaseapp.com",
    projectId: "yanos-app",
    appId: "1:1009404588334:web:f516e079be4cb92f340abf",
    messagingSenderId: "1009404588334",
  },
  api: "https://yanos-api.yanos.workers.dev",
  apps: "https://yanos-apps.yanos.workers.dev",
  repo: "https://github.com/yan-zhaltkevich/yanos-next",
  legacy: "https://github.com/yan-zhaltkevich/yanos-legacy",
  site: "https://yanos-os.web.app",
  bot: "yan_os_bot",
  version: "2.0.0",
};
const FB = "https://www.gstatic.com/firebasejs/13.5.1/";
const MB = 1024 * 1024;

// ===== icons (24×24 strokes) =====
const G = {
  home: '<path d="M4 11l8-7 8 7v8a2 2 0 0 1-2 2h-3v-6h-6v6H6a2 2 0 0 1-2-2z"/>',
  apps: '<rect x="4" y="4" width="7" height="7" rx="2.2"/><rect x="13" y="4" width="7" height="7" rx="2.2"/><rect x="4" y="13" width="7" height="7" rx="2.2"/><rect x="13" y="13" width="7" height="7" rx="3.5"/>',
  drive: '<path d="M3.5 8.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
  music: '<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M4.2 7.5l2.2 1.3M17.6 15.2l2.2 1.3M4.2 16.5l2.2-1.3M17.6 8.8l2.2-1.3"/><circle cx="12" cy="12" r="7.2"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>', plus: '<path d="M12 5v14M5 12h14"/>', back: '<path d="M15 5l-7 7 7 7"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>', more: '<circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/>',
  play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>', pause: '<path d="M8 5v14M16 5v14" stroke-width="3"/>',
  prev: '<path d="M18 6l-8 6 8 6zM6 6v12"/>', next: '<path d="M6 6l8 6-8 6zM18 6v12"/>',
  shuffle: '<path d="M4 7h3l10 10h3M4 17h3l3-3M14 10l3-3h3M18 4l2 3-2 3M18 14l2 3-2 3"/>', repeat: '<path d="M4 11V9a3 3 0 0 1 3-3h12l-3-3M20 13v2a3 3 0 0 1-3 3H5l3 3"/>',
  chev: '<path d="M9 5l7 7-7 7"/>', lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  tg: '<path d="M21 4L3 11l6 2 2 6 3-4 5 4z"/><path d="M9 13l12-9"/>',
  github: '<path d="M9 19c-4 1.3-4-2-6-2.5M15 21v-3.4a3 3 0 0 0-.8-2.3c2.7-.3 5.5-1.3 5.5-6a4.7 4.7 0 0 0-1.3-3.2 4.3 4.3 0 0 0-.1-3.2s-1-.3-3.4 1.3a11.6 11.6 0 0 0-6 0C6.5 2.6 5.5 2.9 5.5 2.9a4.3 4.3 0 0 0-.1 3.2A4.7 4.7 0 0 0 4 9.3c0 4.6 2.8 5.7 5.5 6a3 3 0 0 0-.8 2.3V21"/>',
  heart: '<path d="M12 20s-7-4.4-8.6-8.8C2.3 8.1 4.3 5 7.4 5c1.8 0 3.3 1 4.6 2.7C13.3 6 14.8 5 16.6 5c3.1 0 5.1 3.1 4 6.2C19 15.6 12 20 12 20z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.7 4 5.7 4 9s-1.4 6.3-4 9c-2.6-2.7-4-5.7-4-9s1.4-6.3 4-9z"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>', download: '<path d="M12 4v12M7 11l5 5 5-5M5 20h14"/>',
  file: '<path d="M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M14 3v5h5"/>',
  img: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.7"/><path d="M20.5 16l-5-5-8 8.5"/>',
  film: '<rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="M3.5 9h17M3.5 15h17M8 5v14M16 5v14"/>',
  wave: '<path d="M3 12h2l2-5 3 10 3-14 3 12 2-3h3"/>', doc: '<path d="M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M9 12h6M9 15.5h6M9 8.5h2"/>',
  sheet: '<rect x="3.5" y="4" width="17" height="16" rx="3"/><path d="M3.5 9.5h17M3.5 14.5h17M9.5 4v16"/>',
  pdf: '<path d="M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M8.5 16.5c1.5-3 3.5-7 4-8 .5 2 2 4 3 5-2-.3-5 .5-7 3z"/>',
  zip: '<path d="M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M11 3v2h2v2h-2v2h2v2h-2v3"/>',
  code: '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>', shield: '<path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
  people: '<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19c.6-3.3 2.8-5 5.5-5s4.9 1.7 5.5 5"/><circle cx="16.5" cy="9.5" r="2.4"/><path d="M15.5 14.2c2.3 0 4.4 1.4 5 4.3"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
  edit: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>', folderplus: '<path d="M3.5 8.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><path d="M12 11v5M9.5 13.5h5"/>',
  move: '<path d="M3.5 8.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><path d="M10 14h5M13 11.5l2.5 2.5-2.5 2.5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/>', logout: '<path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9"/>',
  ban: '<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>', eye: '<path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M3 3l18 18M10.6 5.1A9.7 9.7 0 0 1 12 5c6 0 9.5 7 9.5 7a16 16 0 0 1-3 3.8M6.3 6.4A16 16 0 0 0 2.5 12S6 19 12 19a9 9 0 0 0 4.6-1.2"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="3"/><path d="M11 18.5h2"/>', box: '<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/>',
  star: '<path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  cloud: '<path d="M7 18a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.4 1.6A3.8 3.8 0 0 1 17.5 18z"/>', bolt: '<path d="M13 3L5 13h6l-1 8 8-10h-6z"/>',
  ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
};
const ic = (n, s = "") => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"${s ? ` style="${s}"` : ""}>${G[n] || G.apps}</svg>`;
const GR = { blue: "#3c7bff,#6a4dff", violet: "#8b5cf6,#c04cff", pink: "#ff4d8d,#ff8a5c", orange: "#ff8a3d,#ffb020", green: "#12b886,#5fd068", teal: "#14b8c4,#3c7bff",
  red: "#ff4d4f,#ff8a3d", indigo: "#4c6ef5,#15aabf", slate: "#5c677d,#2f3a52", gold: "#f2b705,#ff7a00", lime: "#7ac143,#20c997", night: "#2a2f6b,#7b5cff", tg: "#2aabee,#3768ff" };
const grad = (k) => `linear-gradient(140deg, ${GR[k] || GR.blue})`;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const $ = (s) => document.querySelector(s);

// ===== state =====
const PREFS_KEY = "yanos.prefs";
const prefs = Object.assign({ theme: "light", accent: "", lang: "", recent: [] }, JSON.parse(localStorage.getItem(PREFS_KEY) || "{}"));
const savePrefs = () => localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
const S = {
  tab: "home", demo: new URLSearchParams(location.search).has("demo"),
  authReady: false, user: null, me: null,
  apps: null, cat: "all", q: "",
  drive: { folder: "", data: null, q: "", loading: false },
  music: null,
  player: { queue: [], i: -1, playing: false, shuffle: false, repeat: false, pos: 0, dur: 0 },
  linkWait: null, installEvt: null, admin: { tab: "users", users: null, apps: null }, dev: { mine: null },
};
const LANGS = ["ru", "en"];
S.lang = LANGS.includes(prefs.lang) ? prefs.lang : (/^(ru|uk|be|kk)/i.test(navigator.language || "") ? "ru" : "en");
const t = (k, ...a) => { const v = (STR[S.lang] && STR[S.lang][k]) ?? STR.en[k] ?? k; return typeof v === "function" ? v(...a) : v; };
const L = (o) => (o && (o[S.lang] || o.en || o.ru || Object.values(o)[0])) || "";

const signedIn = () => !!(S.me && !S.me.banned);
const linked = () => !!(S.me && S.me.tg);
const isDark = () => prefs.theme === "dark" || (prefs.theme === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
const firstName = () => ((S.me && S.me.name) || (S.user && S.user.displayName) || "").split(" ")[0];
const fmtSize = (n) => n >= 1024 * MB ? (n / 1024 / MB).toFixed(1).replace(".", t("dec")) + " " + t("gb") : n >= MB ? (n / MB).toFixed(1).replace(".", t("dec")) + " " + t("mb") : Math.max(1, Math.round(n / 1024)) + " " + t("kb");
const fmtTime = (s) => { s = Math.max(0, Math.floor(s || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
const fmtDate = (ts) => new Date(ts * 1000).toLocaleDateString(S.lang === "ru" ? "ru-RU" : "en-GB", { day: "numeric", month: "short", year: new Date(ts * 1000).getFullYear() === new Date().getFullYear() ? undefined : "numeric" });

function applyTheme() {
  const dark = isDark();
  document.documentElement.className = (dark ? "dark " : "") + (prefs.accent ? "acc-" + prefs.accent : "");
  document.documentElement.lang = S.lang;
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.content = dark ? "#07080c" : "#eef0f6";
  const fr = document.querySelector(".win iframe");
  if (fr && fr.contentWindow) fr.contentWindow.postMessage({ yanos: "event", name: "theme", value: dark ? "dark" : "light" }, CFG.apps);
}

function toast(text, bad) {
  const d = document.createElement("div");
  d.className = "toast glass" + (bad ? " err" : "");
  d.setAttribute("role", "status");
  d.textContent = text;
  document.body.append(d);
  setTimeout(() => d.remove(), bad ? 3600 : 2000);
}
const errText = (e) => t("err_" + (e && e.code)) !== "err_" + (e && e.code) ? t("err_" + e.code) : t("err_failed");

// ===== sign-in (Firebase Auth) =====
let auth = null, fba = null;
async function initAuth() {
  if (S.demo) {                                    // ?demo, ?demo=notg (no Telegram yet), ?demo=out (signed out)
    const q = new URLSearchParams(location.search), v = q.get("demo");   // &dark, &lang=ru, &play: for screenshots
    S.authReady = true;
    if (v !== "out") { S.user = { displayName: "Alex" }; S.me = { ...DEMO.me, tg: v === "notg" ? null : DEMO.me.tg }; }
    if (q.has("dark")) prefs.theme = "dark";
    if (LANGS.includes(q.get("lang"))) S.lang = q.get("lang");
    if (q.has("play")) { S.music = DEMO.tracks; Object.assign(S.player, { queue: DEMO.tracks, i: 0, playing: true, pos: 83, dur: 248 }); }
    render(); loadApps(); return;
  }
  try {
    const [{ initializeApp }, A] = await Promise.all([import(FB + "firebase-app.js"), import(FB + "firebase-auth.js")]);
    fba = A;
    auth = A.getAuth(initializeApp(CFG.firebase));
    A.getRedirectResult(auth).catch((e) => toast(t("signin_failed") + " · " + e.code, true));
    A.onAuthStateChanged(auth, async (u) => {
      S.user = u;
      if (u) await loadMe(); else S.me = null;
      S.authReady = true;
      S.drive.data = null; S.music = null; S.dev.mine = null;
      render();
      loadApps();
    });
  } catch (e) {
    S.authReady = true;
    render();
    loadApps();
    toast(t("offline"), true);
  }
}
async function signIn() {
  if (!fba) return toast(t("offline"), true);
  const p = new fba.GoogleAuthProvider();
  p.setCustomParameters({ prompt: "select_account" });
  try {
    await fba.signInWithPopup(auth, p);
    closeLayer();
  } catch (e) {
    if (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment") return fba.signInWithRedirect(auth, p);
    if (e.code !== "auth/popup-closed-by-user" && e.code !== "auth/cancelled-popup-request") toast(t("signin_failed") + " · " + e.code, true);
  }
}
async function signOutNow() {
  stopMusic();
  if (S.demo) { S.me = null; S.user = null; return render(); }
  await fba.signOut(auth);
  toast(t("signed_out"));
}
async function loadMe() {
  try {
    S.me = await api("me");
    if (S.me.banned) toast(t("banned"), true);
    if (S.me.lang && LANGS.includes(S.me.lang) && !prefs.lang) S.lang = S.me.lang;
  } catch (e) {
    S.me = null;
    toast(errText(e), true);
  }
}

// ===== the API =====
async function api(path, { method = "GET", body } = {}) {
  if (S.demo) return demoApi(path, method, body);
  const h = {};
  if (auth && auth.currentUser) h.authorization = "Bearer " + (await auth.currentUser.getIdToken());
  if (body !== undefined && typeof body !== "string" && !(body instanceof Blob)) { h["content-type"] = "application/json"; body = JSON.stringify(body); }
  let r;
  try { r = await fetch(CFG.api + "/v1/" + path, { method, headers: h, body }); } catch { const e = new Error("network"); e.code = "network"; throw e; }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error || "failed"); e.code = j.error || "failed"; e.status = r.status; throw e; }
  return j;
}
// Uploads with progress (fetch can not report upload progress).
async function upload(path, blob, headers, onProgress) {
  if (S.demo) { await new Promise((r) => setTimeout(r, 600)); onProgress && onProgress(1); return {}; }
  const token = await auth.currentUser.getIdToken();
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open("POST", CFG.api + "/v1/" + path);
    x.setRequestHeader("authorization", "Bearer " + token);
    for (const [k, v] of Object.entries(headers || {})) x.setRequestHeader(k, v);
    x.upload.onprogress = (e) => onProgress && onProgress(e.loaded / (e.total || blob.size || 1));
    x.onload = () => {
      let j = {};
      try { j = JSON.parse(x.responseText); } catch { /* empty */ }
      if (x.status < 300) return resolve(j);
      const e = new Error(j.error || "failed"); e.code = j.error || (x.status === 413 ? "too_big" : "failed"); reject(e);
    };
    x.onerror = () => { const e = new Error("network"); e.code = "network"; reject(e); };
    x.send(blob);
  });
}

// ===== data =====
async function loadApps() {
  try { S.apps = (await api("apps")).apps; } catch { S.apps = S.apps || []; }
  if (["home", "apps"].includes(S.tab)) render();
}
async function loadDrive() {
  if (!linked()) return;
  S.drive.loading = true;
  try {
    const q = S.drive.q ? "&q=" + encodeURIComponent(S.drive.q) : "";
    S.drive.data = await api("drive?folder=" + encodeURIComponent(S.drive.folder) + q);
  } catch (e) {
    S.drive.data = { folder: S.drive.folder, folders: [], files: [], usage: { n: 0, size: 0 }, error: true };   // shown empty, not asked again in a loop
    toast(errText(e), true);
    if (e.code === "link_telegram") await loadMe();
  }
  S.drive.loading = false;
  if (S.tab === "drive" || S.tab === "home") render();
}
async function loadMusic() {
  if (!linked()) return;
  try { S.music = (await api("music")).tracks; } catch (e) { S.music = []; toast(errText(e), true); }
  if (S.tab === "music" || S.tab === "home") render();
}

// ===== screens =====
const TABS = [["home", "home", "home"], ["apps", "apps", "apps"], ["drive", "drive", "drive"], ["music", "music", "music"], ["settings", "settings", "gear"]];
const hello = () => { const h = new Date().getHours(); return t(h < 5 ? "night" : h < 12 ? "morning" : h < 18 ? "day" : "evening"); };

function appIcon(a, size) {
  const st = size ? `width:${size}px;height:${size}px;border-radius:${Math.round(size * 0.31)}px` : "";
  const inner = a.icon && /\.(png|svg|webp|jpg|jpeg)$/i.test(a.icon) ? `<img src="${esc(a.url + a.icon)}" alt="" loading="lazy">`
    : a.icon ? `<span class="emoji">${esc(a.icon)}</span>` : ic("box");
  return `<span class="icon" style="background:${grad(a.color)};${st}">${inner}</span>`;
}
const tile = (a) => `<button class="tile" data-open="${esc(a.slug)}">${appIcon(a)}${a.private ? `<span class="lockdot" title="${esc(t("private_app"))}">${ic("lock")}</span>` : ""}<span>${esc(L(a.name))}</span></button>`;

function home() {
  const apps = S.apps || [];
  const recent = prefs.recent.map((s) => apps.find((a) => a.slug === s)).filter(Boolean);
  const show = [...recent, ...apps.filter((a) => !recent.includes(a))].slice(0, 8);
  const tr = S.player.queue[S.player.i];
  let cards = "";
  if (!S.authReady) cards = "";
  else if (!signedIn()) {
    cards = `<div class="card glass" style="display:flex;align-items:center;gap:14px"><span class="badge" style="background:${grad("blue")}">${ic("lock")}</span>
      <div style="flex:1"><h3>${t("home_signin_t")}</h3><div class="sub">${t("home_signin_s")}</div></div><button class="btn pri sm" data-act="signin">${t("signin")}</button></div>`;
  } else if (!linked()) {
    cards = `<div class="card glass" data-tab="drive" style="display:flex;align-items:center;gap:14px;cursor:pointer"><span class="badge" style="background:${grad("tg")}">${ic("tg")}</span>
      <div style="flex:1"><h3>${t("home_tg_t")}</h3><div class="sub">${t("home_tg_s")}</div></div><span class="chev">${ic("chev")}</span></div>`;
  } else {
    if (!S.drive.data && !S.drive.loading) loadDrive();
    const u = S.drive.data && S.drive.data.usage;
    cards = `<div class="cards">
      <div class="card glass" data-tab="music" style="cursor:pointer;display:flex;gap:14px;align-items:center">
        ${tr && tr.thumb ? `<img class="art" src="${esc(tr.thumb)}" alt="" style="width:84px;height:84px;border-radius:22px;flex:none;object-fit:cover">` : `<div class="art" style="width:84px;height:84px;border-radius:22px;flex:none"></div>`}
        <div style="flex:1;min-width:0"><div class="sub">${tr ? (S.player.playing ? `<span class="eq"><i></i><i></i><i></i></span> ${t("now_playing")}` : t("paused")) : t("music")}</div>
          <h3 style="margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${tr ? esc(trackTitle(tr)) : t("music_home_empty")}</h3><div class="sub">${tr ? esc(trackArtist(tr)) : t("music_home_hint")}</div></div>
        ${tr ? `<button class="round pri" data-act="play" aria-label="${t("play")}">${ic(S.player.playing ? "pause" : "play")}</button>` : ""}
      </div>
      <div class="card glass" data-tab="drive" style="cursor:pointer"><div style="display:flex;justify-content:space-between;align-items:center"><h3>${t("drive")}</h3><span class="lock">${ic("tg")} Telegram</span></div>
        <div class="sub">${u ? t("usage", u.n, fmtSize(u.size)) : t("loading")}</div>
        <div class="meter"><i style="width:${u && u.n ? 100 : 0}%;background:linear-gradient(90deg,var(--a1),var(--a2))"></i></div>
        <div class="legend"><span>${t("drive_free")}</span></div></div>
    </div>`;
  }
  return `<section class="screen">
    <div class="hero"><div class="row"><div><h1>${hello()}${firstName() ? ", " + esc(firstName()) : ""}</h1><p>${new Date().toLocaleDateString(S.lang === "ru" ? "ru-RU" : "en-GB", { weekday: "long", day: "numeric", month: "long" })}</p></div>
      <button class="round glass" data-tab="apps" aria-label="${t("search")}">${ic("search")}</button></div></div>
    ${cards}
    <div class="cap">${t("apps")}</div>
    ${show.length ? `<div class="grid glass" style="grid-template-columns:repeat(auto-fill,minmax(82px,1fr))">${show.map(tile).join("")}</div>`
      : `<div class="card glass empty"><span class="badge" style="background:${grad("orange")}">${ic("box")}</span><h3>${t("apps_empty_t")}</h3><p>${t("apps_empty_s")}</p><button class="btn pri" data-tab="dev">${ic("code")} ${t("developer")}</button></div>`}
    <div class="cap">${t("featured")}</div>
    <div class="hscroll">
      <div class="feature" data-tab="drive" style="background:${grad("tg")}"><span class="big">${ic("tg")}</span><small>${t("f_drive_k")}</small><h3>${t("f_drive_t")}</h3><p>${t("f_drive_s")}</p></div>
      <div class="feature" data-tab="dev" style="background:${grad("orange")}"><span class="big">${ic("upload")}</span><small>${t("f_dev_k")}</small><h3>${t("f_dev_t")}</h3><p>${t("f_dev_s")}</p></div>
      <div class="feature" data-act="${standalone() ? "repo" : "install"}" style="background:${grad("night")}"><span class="big">${ic(standalone() ? "github" : "phone")}</span>
        <small>${t(standalone() ? "f_src_k" : "f_inst_k")}</small><h3>${t(standalone() ? "f_src_t" : "f_inst_t")}</h3><p>${t(standalone() ? "f_src_s" : "f_inst_s")}</p></div>
    </div>
  </section>`;
}

function appsScreen() {
  const all = S.apps || [];
  const cats = ["all", ...new Set(all.map((a) => a.category))];
  const q = S.q.toLowerCase();
  const list = all.filter((a) => (S.cat === "all" || a.category === S.cat) && (!q || (L(a.name) + " " + L(a.descr)).toLowerCase().includes(q)));
  return `<section class="screen">
    <div class="hero"><div class="row"><div><h1>${t("apps")}</h1><p>${S.apps ? t("apps_count", all.length) : t("loading")}</p></div>
      <div class="row-gap">${S.me && S.me.admin ? `<button class="btn soft sm glass" data-tab="admin">${ic("shield", "width:18px;height:18px")} admin+</button>` : ""}
      <button class="btn pri sm" data-tab="dev">${ic("code", "width:18px;height:18px")} ${t("developer")}</button></div></div></div>
    <label class="search glass">${ic("search")}<input id="q" placeholder="${t("find_app")}" value="${esc(S.q)}" autocomplete="off"></label>
    ${cats.length > 2 ? `<div class="chips">${cats.map((k) => `<button class="chip ${S.cat === k ? "on" : ""}" data-cat="${esc(k)}">${t("cat_" + k)}</button>`).join("")}</div>` : ""}
    ${!S.apps ? `<div class="boot"><div class="spin"></div></div>`
      : list.length ? `<div class="grid glass" style="margin-top:6px">${list.map(tile).join("")}</div>`
      : `<div class="card glass empty"><span class="badge" style="background:${grad("orange")}">${ic("box")}</span><h3>${t(all.length ? "nothing_found" : "apps_empty_t")}</h3><p>${t(all.length ? "nothing_found_s" : "apps_empty_s")}</p>${all.length ? "" : `<button class="btn pri" data-tab="dev">${t("developer")}</button>`}</div>`}
  </section>`;
}

// Drive and Music need: Google sign-in, then Telegram.
function gate(title) {
  if (!S.authReady) return `<section class="screen"><div class="hero"><h1>${title}</h1></div><div class="boot"><div class="spin"></div></div></section>`;
  if (S.me && S.me.banned) return `<section class="screen"><div class="hero"><h1>${title}</h1></div><div class="card glass empty"><span class="badge" style="background:${grad("red")}">${ic("ban")}</span><h3>${t("banned")}</h3></div></section>`;
  if (!signedIn()) return `<section class="screen"><div class="hero"><h1>${title}</h1></div>
    <div class="card glass empty"><span class="badge" style="background:${grad("blue")}">${ic("lock")}</span><h3>${t("need_signin")}</h3><p>${t("need_signin_s")}</p><button class="btn pri" data-act="signin">${googleLogo()} ${t("signin_google")}</button></div></section>`;
  if (!linked()) return `<section class="screen"><div class="hero"><h1>${title}</h1></div>${tgCard()}</section>`;
  return null;
}
function tgCard() {
  return `<div class="tgcard glass">
    <div class="tgicon">${ic("tg")}</div>
    <h2>${t("tg_t")}</h2><p>${t("tg_s")}</p>
    <ul class="points">
      <li><span class="dot">${ic("cloud")}</span><div><b>${t("tg_p1")}</b><span>${t("tg_p1s")}</span></div></li>
      <li><span class="dot">${ic("tg")}</span><div><b>${t("tg_p2")}</b><span>${t("tg_p2s", CFG.bot)}</span></div></li>
      <li><span class="dot">${ic("lock")}</span><div><b>${t("tg_p3")}</b><span>${t("tg_p3s")}</span></div></li>
    </ul>
    <button class="btn pri" data-act="link" style="width:100%">${ic("tg")} ${t("tg_link")}</button>
    ${S.linkWait ? `<div class="waiting"><div class="spin" style="width:20px;height:20px;border-width:2.5px"></div><span>${t("tg_waiting")}</span></div>` : ""}
    <p class="hint" style="margin-top:12px">${t("tg_old")}</p>
  </div>`;
}

const fileGlyph = (f) => /^image\//.test(f.mime) ? ["img", "teal"] : /^video\//.test(f.mime) ? ["film", "violet"] : /^audio\//.test(f.mime) || f.kind === "music" ? ["wave", "pink"]
  : /pdf/.test(f.mime) ? ["pdf", "red"] : /(sheet|excel|csv)/.test(f.mime) ? ["sheet", "green"] : /(zip|rar|7z|tar|compress)/.test(f.mime) ? ["zip", "slate"]
  : /(word|text|document|rtf|markdown)/.test(f.mime || "") ? ["doc", "blue"] : ["file", "slate"];

function driveScreen() {
  const g = gate(t("drive"));
  if (g) return g;
  const d = S.drive.data;
  if (!d && !S.drive.loading) loadDrive();
  const parts = S.drive.folder ? S.drive.folder.split("/") : [];
  const crumbs = `<div class="crumbs"><button data-folder="">${t("drive")}</button>${parts.map((p, i) => `${ic("chev")}<button data-folder="${esc(parts.slice(0, i + 1).join("/"))}">${esc(p)}</button>`).join("")}</div>`;
  const rows = !d ? `<div class="boot"><div class="spin"></div></div>`
    : (d.folders.length + d.files.length === 0) ? `<div class="card glass empty"><span class="badge" style="background:${grad("tg")}">${ic("upload")}</span><h3>${t(S.drive.q ? "nothing_found" : "drive_empty")}</h3><p>${t(S.drive.q ? "nothing_found_s" : "drive_empty_s", CFG.bot)}</p></div>`
    : `<div class="list glass">${d.folders.map((f) => `<div class="item tap" data-folder="${esc((S.drive.folder ? S.drive.folder + "/" : "") + f.name)}"><span class="badge" style="background:${grad("orange")}">${ic("drive", "width:20px;height:20px")}</span>
        <div class="tx"><b>${esc(f.name)}</b><span>${t("n_files", f.n)}</span></div><button class="round" data-dirmenu="${esc((S.drive.folder ? S.drive.folder + "/" : "") + f.name)}" aria-label="${t("more")}">${ic("more", "width:18px;height:18px")}</button></div>`).join("")}
      ${d.files.map((f) => { const [g, c] = fileGlyph(f); return `<div class="item tap" data-file="${esc(f.id)}">${f.thumb ? `<img class="thumb" src="${esc(f.thumb)}" alt="" loading="lazy">` : `<span class="badge" style="background:${grad(c)}">${ic(g, "width:20px;height:20px")}</span>`}
        <div class="tx"><b>${esc(f.name)}</b><span>${fmtSize(f.size)} · ${fmtDate(f.created)}${S.drive.q && f.folder ? " · " + esc(f.folder) : ""}</span></div><span class="chev">${ic("more", "width:18px;height:18px")}</span></div>`; }).join("")}</div>`;
  return `<section class="screen">
    <div class="hero"><div class="row"><div><h1>${t("drive")}</h1><p>${d ? t("usage", d.usage.n, fmtSize(d.usage.size)) + " · Telegram" : t("loading")}</p></div>
      <button class="round glass" data-act="newfolder" aria-label="${t("new_folder")}">${ic("folderplus")}</button></div></div>
    <label class="search glass">${ic("search")}<input id="dq" placeholder="${t("find_file")}" value="${esc(S.drive.q)}" autocomplete="off"></label>
    ${S.drive.q ? "" : crumbs}
    ${rows}
    <button class="fab round pri" data-act="upload" aria-label="${t("upload")}" style="width:58px;height:58px;border-radius:20px">${ic("upload")}</button>
  </section>`;
}

const trackTitle = (f) => (f.meta && f.meta.title) || f.name.replace(/\.[a-z0-9]{2,4}$/i, "");
const trackArtist = (f) => (f.meta && f.meta.performer) || t("unknown_artist");

function musicScreen() {
  const g = gate(t("music"));
  if (g) return g;
  if (!S.music) { loadMusic(); return `<section class="screen"><div class="hero"><h1>${t("music")}</h1></div><div class="boot"><div class="spin"></div></div></section>`; }
  const P = S.player, tr = P.queue[P.i];
  const player = tr ? `<div class="player glass">
      ${tr.thumb ? `<img class="cover art" src="${esc(tr.thumb)}" alt="" style="width:100%;object-fit:cover">` : `<div class="cover art"></div>`}
      <div><div class="sub">${P.playing ? `<span class="eq"><i></i><i></i><i></i></span> ${t("now_playing")}` : t("paused")}</div><h2>${esc(trackTitle(tr))}</h2><div class="by">${esc(trackArtist(tr))}</div>
        <div class="track" data-act="seek" style="cursor:pointer"><i id="trk" style="width:${P.dur ? (P.pos / P.dur) * 100 : 0}%"></i></div><div class="times"><span id="tcur">${fmtTime(P.pos)}</span><span id="tdur">${fmtTime(P.dur || (tr.meta && tr.meta.duration))}</span></div>
        <div class="controls"><button class="round" data-act="shuffle" aria-label="${t("shuffle")}" style="${P.shuffle ? "color:var(--a1)" : ""}">${ic("shuffle")}</button>
          <button class="round" data-act="prev" aria-label="${t("prev")}" style="background:var(--fill)">${ic("prev")}</button>
          <button class="round pri big" data-act="play" aria-label="${t("play")}">${ic(P.playing ? "pause" : "play")}</button>
          <button class="round" data-act="next" aria-label="${t("next")}" style="background:var(--fill)">${ic("next")}</button>
          <button class="round" data-act="repeat" aria-label="${t("repeat")}" style="${P.repeat ? "color:var(--a1)" : ""}">${ic("repeat")}</button></div></div>
    </div>` : "";
  const list = S.music.length ? `<div class="list glass">${S.music.map((f, i) => `<div class="item tap" data-track="${i}">
      ${f.thumb ? `<img class="thumb" src="${esc(f.thumb)}" alt="" loading="lazy">` : `<span class="badge art" style="border-radius:12px;filter:hue-rotate(${(i * 47) % 360}deg)"></span>`}
      <div class="tx"><b style="${tr && tr.id === f.id ? "color:var(--a1)" : ""}">${esc(trackTitle(f))}</b><span>${esc(trackArtist(f))}</span></div>
      <span class="sub">${tr && tr.id === f.id && P.playing ? `<span class="eq"><i></i><i></i><i></i></span>` : fmtTime(f.meta && f.meta.duration)}</span>
      <button class="round" data-trackmenu="${esc(f.id)}" aria-label="${t("more")}">${ic("more", "width:18px;height:18px")}</button></div>`).join("")}</div>`
    : `<div class="card glass empty"><span class="badge" style="background:${grad("pink")}">${ic("music")}</span><h3>${t("music_empty")}</h3><p>${t("music_empty_s", CFG.bot)}</p><button class="btn pri" data-act="upmusic">${ic("upload")} ${t("upload_music")}</button></div>`;
  return `<section class="screen">
    <div class="hero"><div class="row"><div><h1>${t("music")}</h1><p>${t("n_tracks", S.music.length)}</p></div>
      <button class="round pri" data-act="upmusic" aria-label="${t("upload_music")}">${ic("plus")}</button></div></div>
    ${player}
    ${S.music.length ? `<div class="cap">${t("all_tracks")}</div>` : ""}
    ${list}
  </section>`;
}

function settingsScreen() {
  const row = (g, c, title, s, tail, act) => `<div class="item${act ? " tap" : ""}"${act ? ` data-act="${act}"` : ""}><span class="badge" style="background:${grad(c)}">${ic(g, "width:20px;height:20px")}</span><div class="tx"><b>${title}</b>${s ? `<span>${s}</span>` : ""}</div>${tail}</div>`;
  const chev = `<span class="chev">${ic("chev", "width:18px;height:18px")}</span>`, ext = `<span class="chev">${ic("ext", "width:18px;height:18px")}</span>`;
  const me = S.me;
  const photo = me && me.photo ? `<img class="avatar" src="${esc(me.photo)}" alt="" referrerpolicy="no-referrer" style="object-fit:cover">` : `<div class="avatar">${esc((firstName() || "?")[0].toUpperCase())}</div>`;
  return `<section class="screen">
    <div class="hero"><h1>${t("settings")}</h1></div>
    ${signedIn() ? `<div class="card glass" style="display:flex;align-items:center;gap:14px">${photo}<div style="flex:1;min-width:0"><h3>${esc(me.name || firstName())}</h3><div class="sub" style="overflow:hidden;text-overflow:ellipsis">${esc(me.email || "Google")}</div></div><button class="btn soft sm" data-act="signout">${t("signout")}</button></div>`
      : `<div class="card glass" style="display:flex;align-items:center;gap:14px"><div class="avatar" style="background:var(--fill-2)">?</div><div style="flex:1"><h3>${t("not_signed")}</h3><div class="sub">${t("not_signed_s")}</div></div><button class="btn pri sm" data-act="signin">${t("signin")}</button></div>`}
    <div class="cap">${t("storage")}</div>
    <div class="list glass">${row("tg", "tg", "Telegram", !signedIn() ? t("after_signin") : linked() ? t("tg_on", esc(me.tg.name)) : t("tg_off"),
      signedIn() ? (linked() ? `<button class="btn soft sm" data-act="unlink">${t("unlink")}</button>` : `<button class="btn pri sm" data-act="link">${t("connect")}</button>`) : "")}</div>
    <div class="cap">${t("appearance")}</div>
    <div class="card glass"><div class="seg" style="margin-bottom:16px">${[["light", t("light")], ["dark", t("dark")], ["auto", t("auto")]].map(([k, l]) => `<button class="${prefs.theme === k ? "on" : ""}" data-theme="${k}">${l}</button>`).join("")}</div>
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px"><b>${t("accent")}</b><div class="swatches" style="flex-wrap:nowrap">${[["", "#3768ff,#7b5cff"], ["sunset", "#ff6a3d,#ff3d8b"], ["mint", "#12b886,#2fb3ff"], ["rose", "#e64980,#be4bdb"], ["amber", "#f08c00,#e8590c"]].map(([k, c]) => `<button class="${prefs.accent === k ? "on" : ""}" data-acc="${k}" style="background:linear-gradient(135deg,${c})" aria-label="${t("accent")} ${k || "blue"}"></button>`).join("")}</div></div></div>
    <div class="cap">${t("general")}</div>
    <div class="list glass">${row("globe", "teal", t("language"), S.lang === "ru" ? "Русский" : "English", `<div class="seg" style="width:150px"><button class="${S.lang === "ru" ? "on" : ""}" data-lang="ru">RU</button><button class="${S.lang === "en" ? "on" : ""}" data-lang="en">EN</button></div>`)}
      ${standalone() ? "" : row("phone", "night", t("install"), t("install_s"), chev, "install")}
      ${row("code", "orange", t("developer"), t("developer_s"), chev, "dev")}
      ${me && me.admin ? row("shield", "slate", "admin+", t("admin_s"), chev, "admin") : ""}</div>
    <div class="cap">${t("about")}</div>
    <div class="list glass">${row("github", "slate", t("source"), t("source_s"), ext, "repo")}
      ${row("heart", "pink", t("suggest"), t("suggest_s"), ext, "issue")}
      ${row("star", "blue", t("site"), CFG.site.replace("https://", ""), ext, "site")}
      ${row("clock", "violet", t("legacy"), t("legacy_s"), ext, "legacy")}</div>
    <p class="note">YanOS ${CFG.version} · MIT</p>
  </section>`;
}

function devScreen() {
  const mine = S.dev.mine;
  if (signedIn() && !mine) loadMine();
  return `<section class="screen">
    <div class="hero"><div class="row"><div><button class="btn soft sm glass" data-tab="apps" style="margin-bottom:14px">${ic("back", "width:18px;height:18px")} ${t("apps")}</button><h1>${t("developer")}</h1><p>${t("dev_s")}</p></div></div></div>
    ${signedIn() ? `<div class="drop glass" data-act="pickzip" id="drop"><span class="badge" style="background:${grad("orange")}">${ic("upload")}</span><b>${t("dev_drop")}</b><div class="sub">${t("dev_drop_s")}</div></div>`
      : `<div class="card glass empty"><span class="badge" style="background:${grad("blue")}">${ic("lock")}</span><h3>${t("need_signin")}</h3><p>${t("dev_signin")}</p><button class="btn pri" data-act="signin">${googleLogo()} ${t("signin_google")}</button></div>`}
    ${signedIn() ? `<div class="cap">${t("my_apps")}</div>${!mine ? `<div class="boot" style="min-height:120px"><div class="spin"></div></div>` : mine.length ? `<div class="list glass">${mine.map((a) => `<div class="item">
        ${appIcon(a, 40)}<div class="tx"><b>${esc(L(a.name))}</b><span>${esc(a.slug)} · ${fmtSize(a.size)} · ${fmtDate(a.updated)}${a.private ? " · " + t("private_app") : ""}</span></div>
        <button class="round" data-open="${esc(a.slug)}" aria-label="${t("open")}">${ic("play", "width:18px;height:18px")}</button><button class="round" data-delapp="${esc(a.slug)}" aria-label="${t("delete")}">${ic("trash", "width:18px;height:18px")}</button></div>`).join("")}</div>`
      : `<div class="card glass"><div class="sub">${t("my_apps_empty")}</div></div>`}` : ""}
    <div class="cap">${t("dev_how")}</div>
    <div class="card glass">
      <ol style="margin:0;padding-left:20px;display:grid;gap:8px">${["dev_1", "dev_2", "dev_3", "dev_4"].map((k) => `<li>${t(k)}</li>`).join("")}</ol>
      <div class="code">${esc(`<script src="/_yanos/sdk.js"></script>
<script>
  YanOS.ready().then(({ user, theme, lang }) => { … });
  YanOS.storage.set("save", { level: 3 });
</script>`)}</div>
      <div class="code">${esc(`yanos.json
{ "id": "my-app", "name": { "ru": "Моё приложение", "en": "My app" },
  "description": { "ru": "…", "en": "…" }, "icon": "🚀", "color": "violet", "category": "games" }`)}</div>
      <button class="btn soft sm" data-act="devdocs">${ic("github", "width:18px;height:18px")} ${t("dev_docs")}</button>
    </div>
    <input type="file" id="zipin" accept=".zip,application/zip" hidden>
  </section>`;
}
async function loadMine() {
  S.dev.mine = [];
  try { S.dev.mine = (S.apps || (await api("apps")).apps).filter((a) => a.mine); } catch { /* shown empty */ }
  if (S.tab === "dev") render();
}

function adminScreen() {
  if (!(S.me && S.me.admin)) return `<section class="screen"><div class="hero"><h1>admin+</h1></div><div class="card glass empty"><h3>${t("not_admin")}</h3></div></section>`;
  const A = S.admin;
  if (A.tab === "users" && !A.users) adminLoad("users");
  if (A.tab === "apps" && !A.apps) adminLoad("apps");
  const users = A.users ? `<div class="list glass">${A.users.map((u) => `<div class="item">
      ${u.photo ? `<img class="thumb" src="${esc(u.photo)}" alt="" referrerpolicy="no-referrer" style="border-radius:50%">` : `<div class="avatar" style="width:40px;height:40px;font-size:16px">${esc((u.name || u.email || "?")[0].toUpperCase())}</div>`}
      <div class="tx"><b>${esc(u.name || u.email || u.uid)}</b><span>${esc(u.email || "")} · ${t("seen")} ${fmtDate(u.seen)} · ${t("n_files", u.files)}${u.apps ? " · " + t("n_apps", u.apps) : ""}</span></div>
      ${u.tg ? `<span class="pill ok">${ic("tg", "width:12px;height:12px")} TG</span>` : ""}
      ${u.banned ? `<span class="pill bad">${t("blocked")}</span>` : ""}
      <button class="btn soft sm" data-ban="${esc(u.uid)}" data-banned="${u.banned ? 1 : 0}">${u.banned ? t("unblock") : t("block")}</button></div>`).join("")}</div>`
    : `<div class="boot" style="min-height:160px"><div class="spin"></div></div>`;
  const apps = A.apps ? (A.apps.length ? `<div class="list glass">${A.apps.map((a) => `<div class="item">
      ${appIcon(a, 40)}<div class="tx"><b>${esc(L(a.name))}</b><span>${esc(a.slug)} · ${esc(a.by)} · ${fmtSize(a.size)}${a.audience ? " · " + t("only_for", (a.audience.tg || []).length + (a.audience.uid || []).length) : ""}</span></div>
      ${a.hidden ? `<span class="pill bad">${t("hidden")}</span>` : ""}
      <button class="round" data-hide="${esc(a.slug)}" data-hidden="${a.hidden ? 1 : 0}" aria-label="${a.hidden ? t("show") : t("hide")}">${ic(a.hidden ? "eye" : "eyeoff", "width:18px;height:18px")}</button>
      <button class="round" data-aud="${esc(a.slug)}" aria-label="${t("audience")}">${ic("people", "width:18px;height:18px")}</button>
      <button class="round" data-delapp="${esc(a.slug)}" aria-label="${t("delete")}">${ic("trash", "width:18px;height:18px")}</button></div>`).join("")}</div>`
      : `<div class="card glass"><div class="sub">${t("apps_empty_t")}</div></div>`) : `<div class="boot" style="min-height:160px"><div class="spin"></div></div>`;
  return `<section class="screen">
    <div class="hero"><div class="row"><div><button class="btn soft sm glass" data-tab="apps" style="margin-bottom:14px">${ic("back", "width:18px;height:18px")} ${t("apps")}</button><h1>admin+</h1><p>${t("admin_s")}</p></div></div></div>
    <div class="seg glass tabs2"><button class="${A.tab === "users" ? "on" : ""}" data-atab="users">${t("users")}${A.users ? " · " + A.users.length : ""}</button><button class="${A.tab === "apps" ? "on" : ""}" data-atab="apps">${t("apps")}${A.apps ? " · " + A.apps.length : ""}</button></div>
    ${A.tab === "users" ? users : apps}
  </section>`;
}
async function adminLoad(what) {
  S.admin[what] = [];
  try { S.admin[what] = (await api("admin/" + what))[what]; } catch (e) { toast(errText(e), true); }
  if (S.tab === "admin") render();
}

const googleLogo = () => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.3-.2-1.9H12v3.6h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.2z"/><path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z"/><path fill="#FBBC05" d="M6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2z"/><path fill="#EA4335" d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.4L6.4 10c.8-2.3 3-4.1 5.6-4.1z"/></svg>`;
const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

// ===== layers: sheets and the app box =====
const layer = () => $("#layer");
function closeLayer() {
  const box = layer().querySelector(".win");
  if (box) S.openApp = null;
  layer().innerHTML = "";
}
function sheet(body) {
  layer().innerHTML = `<div class="sheet-wrap" data-x><div class="sheet glass" role="dialog" aria-modal="true" style="background:var(--glass-strong)"><div class="grab"></div>${body}</div></div>`;
  const f = layer().querySelector("input, textarea");
  if (f) setTimeout(() => f.focus(), 50);
}
function signinSheet() {
  sheet(`<h2>${t("signin_t")}</h2><p>${t("signin_s")}</p>
    <button class="gbtn" data-act="google">${googleLogo()} ${t("signin_google")}</button>
    <button class="btn soft" style="width:100%" data-x>${t("not_now")}</button>
    <p class="note">${t("signin_note")}</p>`);
}
function ask(title, value = "", hint = "") {
  return new Promise((resolve) => {
    sheet(`<h2>${esc(title)}</h2>${hint ? `<p>${esc(hint)}</p>` : ""}<label class="field"><input class="input" id="askv" value="${esc(value)}" autocomplete="off"></label>
      <div class="two"><button class="btn soft" data-x>${t("cancel")}</button><button class="btn pri" id="askok">${t("ok")}</button></div>`);
    const done = (v) => { closeLayer(); resolve(v); };
    $("#askok").onclick = () => done($("#askv").value.trim() || null);
    $("#askv").onkeydown = (e) => { if (e.key === "Enter") done($("#askv").value.trim() || null); };
    layer().querySelector("[data-x].sheet-wrap").addEventListener("click", (e) => { if (e.target.matches("[data-x]")) resolve(null); });
  });
}
function confirmSheet(title, text, yes) {
  return new Promise((resolve) => {
    sheet(`<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="two"><button class="btn soft" data-x>${t("cancel")}</button><button class="btn pri" id="cfok" style="background:#e5484d;box-shadow:none">${esc(yes)}</button></div>`);
    $("#cfok").onclick = () => { closeLayer(); resolve(true); };
    layer().querySelector(".sheet-wrap").addEventListener("click", (e) => { if (e.target.matches("[data-x]")) resolve(false); });
  });
}

// ===== Drive actions =====
function findFile(id) { return ((S.drive.data && S.drive.data.files) || []).concat(S.music || []).find((f) => f.id === id); }
async function fileSheet(id) {
  const f = findFile(id);
  if (!f) return;
  const [g, c] = fileGlyph(f);
  const big = f.size > 20 * MB && !f.split;
  sheet(`<div class="head">${f.thumb ? `<img class="thumb" src="${esc(f.thumb)}" alt="">` : `<span class="badge" style="background:${grad(c)}">${ic(g, "width:20px;height:20px")}</span>`}<div class="tx"><b>${esc(f.name)}</b><span>${fmtSize(f.size)} · ${fmtDate(f.created)}</span></div></div>
    <div id="pv"></div>
    ${big ? `<div class="waiting" style="background:var(--fill)">${ic("info", "width:20px;height:20px")}<span>${t("big_file")}</span></div>` : ""}
    <div class="menu">
      ${big ? "" : `<button data-fact="open">${ic("eye")} ${t("open")}</button><button data-fact="download">${ic("download")} ${t("download")}</button>`}
      ${f.split ? "" : `<button data-fact="send">${ic("tg")} ${t("send_tg")}</button>`}
      ${/^audio\//.test(f.mime || "") || f.kind === "music" ? `<button data-fact="play">${ic("play")} ${t("play")}</button>` : ""}
      <button data-fact="rename">${ic("edit")} ${t("rename")}</button>
      <button data-fact="move">${ic("move")} ${t("move")}</button>
      <button data-fact="delete" class="danger">${ic("trash")} ${t("delete")}</button>
    </div>`);
  layer().querySelector(".sheet").dataset.file = id;
  if (!big && /^image\//.test(f.mime || "")) {
    try { const { url } = await api(`drive/${id}/url`); const pv = $("#pv"); if (pv) pv.innerHTML = `<img class="preview" src="${esc(url)}" alt="">`; } catch { /* no preview */ }
  }
}
async function fileAction(act, id) {
  const f = findFile(id);
  if (!f) return;
  try {
    if (act === "open" || act === "download") {
      const w = act === "open" ? window.open("about:blank", "_blank") : null;
      const { url } = await api(`drive/${id}/url`);
      if (act === "open") { if (w) w.location = url; else location.href = url; }
      else { const a = document.createElement("a"); a.href = url + "&dl=1"; a.rel = "noopener"; a.click(); }
      return closeLayer();
    }
    if (act === "send") { await api(`drive/${id}/send`, { method: "POST" }); closeLayer(); return toast(t("sent_tg")); }
    if (act === "play") { closeLayer(); return playList([f], 0); }
    if (act === "rename") {
      const name = await ask(t("rename"), f.name);
      if (!name || name === f.name) return;
      await api(`drive/${id}`, { method: "PATCH", body: { name } });
    } else if (act === "move") {
      const folder = await ask(t("move"), f.folder, t("move_hint"));
      if (folder === null) return;
      await api(`drive/${id}`, { method: "PATCH", body: { folder } });
    } else if (act === "delete") {
      closeLayer();
      if (!(await confirmSheet(t("delete_q"), f.name, t("delete")))) return;
      await api(`drive/${id}`, { method: "DELETE" });
      toast(t("deleted"));
    }
    closeLayer();
    S.music = null;
    await loadDrive();
    if (S.tab === "music") loadMusic();
  } catch (e) { toast(errText(e), true); }
}
async function dirMenu(path) {
  sheet(`<div class="head"><span class="badge" style="background:${grad("orange")}">${ic("drive", "width:20px;height:20px")}</span><div class="tx"><b>${esc(path.split("/").pop())}</b><span>${esc(path)}</span></div></div>
    <div class="menu"><button data-dact="rename">${ic("edit")} ${t("rename")}</button><button data-dact="move">${ic("move")} ${t("move")}</button><button data-dact="delete" class="danger">${ic("trash")} ${t("delete_folder")}</button></div>`);
  layer().querySelector(".sheet").dataset.dir = path;
}
async function dirAction(act, path) {
  try {
    if (act === "rename" || act === "move") {
      const parent = path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : "";
      const v = await ask(t(act), act === "rename" ? path.split("/").pop() : parent, act === "move" ? t("move_hint") : "");
      if (v === null) return;
      const to = act === "rename" ? (parent ? parent + "/" : "") + v.replace(/\//g, " ") : (v ? v + "/" : "") + path.split("/").pop();
      if (to !== path) await api("drive/folder", { method: "PATCH", body: { from: path, to } });
    } else if (act === "delete") {
      closeLayer();
      await api("drive/folder?folder=" + encodeURIComponent(path), { method: "DELETE" });
      toast(t("deleted"));
    }
    closeLayer();
    await loadDrive();
  } catch (e) { toast(errText(e), true); }
}
function pickFiles(accept, music) {
  const inp = document.createElement("input");
  inp.type = "file"; inp.multiple = true; if (accept) inp.accept = accept;
  inp.onchange = () => uploadFiles([...inp.files], music);
  inp.click();
}
async function uploadFiles(files, music) {
  if (!files.length) return;
  const tooBig = files.filter((f) => f.size > 50 * MB);
  if (tooBig.length) toast(t("too_big_50", CFG.bot), true);
  files = files.filter((f) => f.size <= 50 * MB && f.size > 0);
  if (!files.length) return;
  sheet(`<h2>${t("uploading")}</h2><p id="upn">${esc(files[0].name)}</p><div class="prog"><i id="upp"></i></div><p class="hint">${t("uploading_s")}</p>`);
  let done = 0;
  for (const f of files) {
    const n = $("#upn"); if (n) n.textContent = `${done + 1} / ${files.length} · ${f.name}`;
    try {
      await upload(`${music ? "music" : "drive"}/upload?folder=${encodeURIComponent(music ? "" : S.drive.folder)}`, f,
        { "x-file-name": encodeURIComponent(f.name), "x-file-type": f.type || "application/octet-stream" },
        (p) => { const b = $("#upp"); if (b) b.style.width = ((done + p) / files.length) * 100 + "%"; });
      done++;
    } catch (e) { toast(f.name + ": " + errText(e), true); }
  }
  closeLayer();
  if (done) toast(t("uploaded", done));
  S.music = null;
  await loadDrive();
  if (S.tab === "music") loadMusic();
}

// ===== Telegram link =====
async function linkTelegram() {
  if (!signedIn()) return signinSheet();
  const w = window.open("about:blank", "_blank");
  try {
    const { url } = await api("tg/link", { method: "POST" });
    if (w) w.location = url; else location.href = url;
    S.linkWait = Date.now();
    render();
    waitForLink();
  } catch (e) { if (w) w.close(); toast(errText(e), true); }
}
async function waitForLink() {
  while (S.linkWait && Date.now() - S.linkWait < 15 * 60 * 1000) {
    await new Promise((r) => setTimeout(r, 2500));
    if (document.hidden) continue;
    try { const me = await api("me"); if (me.tg) { S.me = me; S.linkWait = null; toast(t("tg_linked")); S.drive.data = null; S.music = null; render(); return; } } catch { /* keep waiting */ }
  }
  S.linkWait = null;
  render();
}

// ===== music player =====
const audio = new Audio();
audio.preload = "metadata";
function playList(list, i) {
  S.player.queue = list.slice();
  S.player.i = i;
  playCurrent();
}
async function playCurrent() {
  const P = S.player, tr = P.queue[P.i];
  if (!tr) return;
  P.pos = 0; P.dur = (tr.meta && tr.meta.duration) || 0; P.playing = true;
  render();
  try {
    const { url, big } = S.demo ? { url: "" } : await api(`drive/${tr.id}/url`);
    if (big) { P.playing = false; render(); return toast(t("big_file"), true); }
    if (S.demo) return;
    audio.src = url;
    await audio.play();
  } catch (e) { P.playing = false; render(); if (e.name !== "AbortError") toast(errText(e), true); }
  if ("mediaSession" in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({ title: trackTitle(tr), artist: trackArtist(tr), album: "YanOS", artwork: tr.thumb ? [{ src: tr.thumb, sizes: "320x320", type: "image/jpeg" }] : [{ src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" }] });
  }
}
function togglePlay() {
  const P = S.player;
  if (P.i < 0) { if (S.music && S.music.length) playList(S.music, 0); return; }
  if (S.demo) { P.playing = !P.playing; return render(); }
  if (audio.paused) audio.play().catch(() => {}); else audio.pause();
}
function skip(d) {
  const P = S.player;
  if (!P.queue.length) return;
  if (P.shuffle && d > 0) P.i = Math.floor(Math.random() * P.queue.length);
  else P.i = (P.i + d + P.queue.length) % P.queue.length;
  playCurrent();
}
function stopMusic() { audio.pause(); audio.removeAttribute("src"); S.player = { ...S.player, queue: [], i: -1, playing: false }; }
audio.addEventListener("play", () => { S.player.playing = true; render(); });
audio.addEventListener("pause", () => { S.player.playing = false; render(); });
audio.addEventListener("ended", () => { if (S.player.repeat) { audio.currentTime = 0; audio.play(); } else if (S.player.i < S.player.queue.length - 1 || S.player.shuffle) skip(1); });
audio.addEventListener("timeupdate", () => {
  const P = S.player; P.pos = audio.currentTime; P.dur = audio.duration || P.dur;
  const pct = P.dur ? (P.pos / P.dur) * 100 + "%" : "0%";
  const a = $("#trk"), b = $("#tcur"), c = document.querySelector(".mini .prog i"), d = $("#tdur");
  if (a) a.style.width = pct; if (c) c.style.width = pct; if (b) b.textContent = fmtTime(P.pos); if (d && P.dur) d.textContent = fmtTime(P.dur);
});
if ("mediaSession" in navigator) {
  navigator.mediaSession.setActionHandler("play", () => audio.play());
  navigator.mediaSession.setActionHandler("pause", () => audio.pause());
  navigator.mediaSession.setActionHandler("previoustrack", () => skip(-1));
  navigator.mediaSession.setActionHandler("nexttrack", () => skip(1));
}

// ===== the app box: an app runs in a sealed frame on another address =====
function openApp(slug) {
  const a = (S.apps || []).find((x) => x.slug === slug);
  if (!a) return;
  prefs.recent = [slug, ...prefs.recent.filter((s) => s !== slug)].slice(0, 12);
  savePrefs();
  S.openApp = a;
  const src = a.url + "?lang=" + S.lang + "&theme=" + (isDark() ? "dark" : "light");
  const frame = S.demo
    ? `<iframe title="${esc(L(a.name))}" sandbox="allow-scripts" srcdoc="${esc(demoFrame(a))}"></iframe>`
    : `<iframe title="${esc(L(a.name))}" src="${esc(src)}" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads allow-pointer-lock" allow="fullscreen; clipboard-write; autoplay; camera; microphone"></iframe>`;
  layer().innerHTML = `<div class="box" data-x><div class="win glass" style="background:var(--glass-strong)">
    <header><button class="round" data-x aria-label="${t("close")}">${ic("back")}</button>${appIcon(a, 38)}
      <div class="ttl"><b>${esc(L(a.name))}</b><span class="lock">${ic("lock")} ${t("in_box")}<span class="long">&nbsp;· ${t("in_box_s")}</span></span></div>
      <button class="round" data-act="appinfo" aria-label="${t("about_app")}">${ic("info")}</button><button class="round" data-x aria-label="${t("close")}">${ic("close")}</button></header>
    ${a.needs === "desktop" && matchMedia("(max-width: 700px)").matches ? `<div class="waiting" style="margin:0 12px 8px;background:var(--fill)">${ic("info", "width:18px;height:18px")}<span>${t("needs_desktop")}</span></div>` : ""}
    ${frame}</div></div>`;
}
function appInfo() {
  const a = S.openApp;
  if (!a) return;
  const c = a.credits;
  const over = document.createElement("div");
  over.className = "sheet-wrap";
  over.innerHTML = `<div class="sheet glass" role="dialog" aria-modal="true" style="background:var(--glass-strong)"><div class="grab"></div><div class="head">${appIcon(a, 52)}<div class="tx"><b>${esc(L(a.name))}</b><span>${esc(a.slug)} · ${fmtSize(a.size)}</span></div></div>
    <p>${esc(L(a.descr)) || ""}</p>
    ${c && (c.by || c.license) ? `<div class="list" style="background:var(--fill);margin-bottom:12px">${c.by ? `<div class="item"><div class="tx"><span>${t("author")}</span><b>${esc(c.by)}</b></div></div>` : ""}${c.license ? `<div class="item"><div class="tx"><span>${t("license")}</span><b>${esc(c.license)}</b></div></div>` : ""}${c.source && /^https:\/\//.test(c.source) ? `<div class="item tap" data-href="${esc(c.source)}"><div class="tx"><span>${t("source")}</span><b>${esc(c.source.replace("https://", ""))}</b></div>${ic("ext", "width:18px;height:18px")}</div>` : ""}</div>` : ""}
    <button class="btn soft" style="width:100%" id="infoback">${t("back_to_app")}</button></div>`;
  layer().append(over);
  over.addEventListener("click", (e) => { if (e.target === over || e.target.closest("#infoback")) { e.stopPropagation(); over.remove(); } });
}

window.addEventListener("message", async (e) => {
  const fr = document.querySelector(".win iframe");
  if (!fr || e.source !== fr.contentWindow || e.origin !== CFG.apps || !S.openApp) return;
  const d = e.data;
  if (!d || d.yanos !== "sdk") return;
  const slug = S.openApp.slug;
  const reply = (ok, result, error) => { if (d.id) e.source.postMessage({ yanos: "sdk-reply", id: d.id, ok, result, error }, e.origin); };
  const lk = (k) => `yanos.app.${slug}.${k}`;
  const args = d.args || {};
  try {
    switch (d.method) {
      case "hello": return reply(true, { user: { name: firstName() || "Guest", lang: S.lang }, lang: S.lang, theme: isDark() ? "dark" : "light" });
      case "storage.get": {
        const key = String(args.key || "").slice(0, 200);
        if (!signedIn()) return reply(true, JSON.parse(localStorage.getItem(lk(key)) || "null"));
        return reply(true, (await api(`apps/${slug}/data/${encodeURIComponent(key)}`)).value);
      }
      case "storage.set": {
        const key = String(args.key || "").slice(0, 200);
        if (!signedIn()) { args.value == null ? localStorage.removeItem(lk(key)) : localStorage.setItem(lk(key), JSON.stringify(args.value)); return reply(true, { ok: true }); }
        await api(`apps/${slug}/data/${encodeURIComponent(key)}`, { method: "PUT", body: JSON.stringify(args.value ?? null) });
        return reply(true, { ok: true });
      }
      case "scores.submit": {
        const board = String(args.board || "main").slice(0, 40);
        if (!signedIn()) { const k = lk("best:" + board), cur = JSON.parse(localStorage.getItem(k) || "null"); const best = cur == null ? args.score : Math[args.lower ? "min" : "max"](cur, args.score); localStorage.setItem(k, JSON.stringify(best)); return reply(true, { best }); }
        return reply(true, await api(`apps/${slug}/scores?board=${encodeURIComponent(board)}&lower=${args.lower ? 1 : 0}`, { method: "POST", body: { score: args.score } }));
      }
      case "scores.top": {
        if (!signedIn()) return reply(true, { top: [] });
        const board = String(args.board || "main").slice(0, 40);
        return reply(true, await api(`apps/${slug}/scores?board=${encodeURIComponent(board)}&lower=${args.lower ? 1 : 0}`));
      }
      case "haptic": if (navigator.vibrate) navigator.vibrate(args.kind === "heavy" ? 30 : args.kind === "medium" ? 18 : 8); return;
      case "close": return closeLayer();
      default: return reply(false, null, "unknown_method");
    }
  } catch (err) { reply(false, null, (err && err.code) || "failed"); }
});

// ===== uploading an app (the ZIP is unpacked here, in the browser) =====
async function unzip(buf) {
  const v = new DataView(buf), u8 = new Uint8Array(buf);
  let e = buf.byteLength - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw Object.assign(new Error("zip"), { code: "bad_zip" });
  const n = v.getUint16(e + 10, true);
  let p = v.getUint32(e + 16, true);
  const out = [];
  for (let i = 0; i < n; i++) {
    if (v.getUint32(p, true) !== 0x02014b50) throw Object.assign(new Error("zip"), { code: "bad_zip" });
    const method = v.getUint16(p + 10, true), csize = v.getUint32(p + 20, true);
    const nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), lo = v.getUint32(p + 42, true);
    const name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl));
    p += 46 + nl + xl + cl;
    if (name.endsWith("/") || /(^|\/)(__MACOSX|\.DS_Store|Thumbs\.db|\.git)(\/|$)/.test(name)) continue;
    const start = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true);
    const comp = u8.subarray(start, start + csize);
    let data;
    if (method === 0) data = comp.slice();
    else if (method === 8) data = new Uint8Array(await new Response(new Blob([comp]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
    else throw Object.assign(new Error("zip"), { code: "bad_zip" });
    out.push({ path: name.replace(/\\/g, "/"), data });
  }
  const roots = new Set(out.map((f) => f.path.split("/")[0]));
  if (roots.size === 1 && out.every((f) => f.path.includes("/")) && !out.some((f) => f.path === "index.html")) {
    const r = [...roots][0].length + 1;
    for (const f of out) f.path = f.path.slice(r);
  }
  return out;
}
async function devPick(file) {
  if (!file) return;
  let files;
  try { files = await unzip(await file.arrayBuffer()); } catch (e) { return toast(t("err_bad_zip"), true); }
  if (!files.some((f) => f.path === "index.html")) return toast(t("err_no_index"), true);
  let man = {};
  const mf = files.find((f) => f.path === "yanos.json");
  if (mf) { try { man = JSON.parse(new TextDecoder().decode(mf.data)); } catch { toast(t("bad_manifest"), true); } }
  const asObj = (v) => (v && typeof v === "object" ? v : typeof v === "string" ? { ru: v, en: v } : {});
  const name = asObj(man.name || man.title), descr = asObj(man.description || man.desc);
  const slug = String(man.id || man.slug || file.name.replace(/\.zip$/i, "")).toLowerCase().replace(/^x\./, "").replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 32);
  const iconFile = man.icon_file && files.find((f) => f.path === man.icon_file) ? man.icon_file : (files.find((f) => /^(icon|_icon)\.(png|svg|webp)$/i.test(f.path)) || {}).path;
  const icon = typeof man.icon === "string" && man.icon.length <= 8 && !/\./.test(man.icon) ? man.icon : "";
  const total = files.reduce((s, f) => s + f.data.length, 0);
  const colors = Object.keys(GR).filter((k) => k !== "tg");
  const cats = ["apps", "create", "work", "dev", "games", "life"];
  sheet(`<h2>${t("dev_new")}</h2><p>${t("dev_new_s", files.length, fmtSize(total))}</p>
    <div class="two"><label class="field"><span>${t("f_name")} (RU)</span><input class="input" id="an_ru" value="${esc(name.ru || name.en || "")}"></label>
      <label class="field"><span>${t("f_name")} (EN)</span><input class="input" id="an_en" value="${esc(name.en || name.ru || "")}"></label></div>
    <label class="field"><span>${t("f_descr")}</span><textarea class="input" id="ad">${esc(L(descr))}</textarea></label>
    <div class="two"><label class="field"><span>${t("f_slug")}</span><input class="input" id="as" value="${esc(slug)}" autocapitalize="off" spellcheck="false"></label>
      <label class="field"><span>${t("f_icon")}</span><input class="input" id="ai" value="${esc(icon)}" placeholder="${iconFile ? esc(iconFile) : "🚀"}"></label></div>
    <div class="two"><label class="field"><span>${t("f_color")}</span><select class="input" id="ac">${colors.map((c) => `<option ${c === (man.color || "blue") ? "selected" : ""}>${c}</option>`).join("")}</select></label>
      <label class="field"><span>${t("f_cat")}</span><select class="input" id="acat">${cats.map((c) => `<option value="${c}" ${c === (cats.includes(man.category) ? man.category : "apps") ? "selected" : ""}>${t("cat_" + c)}</option>`).join("")}</select></label></div>
    <p class="hint">${t("dev_public")}</p>
    <div class="prog" id="aprog" hidden><i></i></div>
    <div class="two" style="margin-top:12px"><button class="btn soft" data-x>${t("cancel")}</button><button class="btn pri" id="apub">${ic("upload", "width:18px;height:18px")} ${t("publish")}</button></div>`);
  $("#apub").onclick = async () => {
    const nm = { ru: $("#an_ru").value.trim(), en: $("#an_en").value.trim() };
    if (!nm.ru && !nm.en) return toast(t("err_no_name"), true);
    const d = $("#ad").value.trim();
    const header = {
      slug: $("#as").value.trim().toLowerCase(), name: { ru: nm.ru || nm.en, en: nm.en || nm.ru },
      descr: d ? { ru: S.lang === "ru" ? d : descr.ru || d, en: S.lang === "en" ? d : descr.en || d } : descr,
      icon: $("#ai").value.trim() || iconFile || "", color: $("#ac").value, category: $("#acat").value,
      needs: man.needs === "desktop" || man.needs === "phone" ? man.needs : null, credits: man.credits || null,
      files: files.map((f) => ({ path: f.path, size: f.data.length, type: "" })),
    };
    const hb = new TextEncoder().encode(JSON.stringify(header));
    const lb = new Uint8Array(4);
    new DataView(lb.buffer).setUint32(0, hb.length);
    $("#apub").disabled = true;
    $("#aprog").hidden = false;
    try {
      const r = await upload("apps", new Blob([lb, hb, ...files.map((f) => f.data)]), { "content-type": "application/octet-stream" },
        (p) => { const b = $("#aprog i"); if (b) b.style.width = p * 100 + "%"; });
      closeLayer();
      toast(t("published"));
      S.dev.mine = null;
      await loadApps();
      if (r.app) { S.dev.mine = null; render(); }
    } catch (e) { $("#apub").disabled = false; toast(errText(e), true); }
  };
}

// ===== render =====
function render() {
  applyTheme();
  const screens = { home, apps: appsScreen, drive: driveScreen, music: musicScreen, settings: settingsScreen, dev: devScreen, admin: adminScreen };
  const main = $("#main");
  const keep = document.activeElement && document.activeElement.id;
  const caret = keep && document.activeElement.selectionStart;
  main.innerHTML = (screens[S.tab] || home)();
  if (keep && (keep === "q" || keep === "dq")) { const n = $("#" + keep); if (n) { n.focus(); try { n.setSelectionRange(caret, caret); } catch { /* not text */ } } }
  const current = S.tab === "dev" || S.tab === "admin" ? "apps" : S.tab;
  const nav = TABS.map(([k, l, g]) => `<button class="${current === k ? "on" : ""}" data-tab="${k}" aria-label="${t(l)}"${current === k ? ' aria-current="page"' : ""}>${ic(g)}<span>${t(l)}</span></button>`).join("");
  $("#bar").innerHTML = nav;
  $("#railnav").innerHTML = nav;
  $("#railme").innerHTML = signedIn()
    ? `<div class="item" style="padding:10px">${S.me.photo ? `<img class="avatar" src="${esc(S.me.photo)}" alt="" referrerpolicy="no-referrer" style="width:38px;height:38px;object-fit:cover">` : `<div class="avatar" style="width:38px;height:38px;font-size:16px">${esc((firstName() || "?")[0])}</div>`}<div class="tx"><b>${esc(S.me.name || "")}</b><span>${linked() ? "Google · Telegram" : "Google"}</span></div></div>`
    : S.authReady ? `<button class="btn pri" style="width:100%" data-act="signin">${t("signin")}</button>` : "";
  const P = S.player, tr = P.queue[P.i];
  $("#mini").innerHTML = tr && S.tab !== "music" && !(S.tab === "home" && linked()) ? `<div class="mini glass ${P.playing ? "" : "paused"}" data-tab="music">${tr.thumb ? `<img class="art" src="${esc(tr.thumb)}" alt="" style="object-fit:cover">` : `<span class="art"></span>`}<div class="t"><b>${esc(trackTitle(tr))}</b><span>${esc(trackArtist(tr))}</span></div>
      <button class="round" data-act="play" aria-label="${t("play")}">${ic(P.playing ? "pause" : "play")}</button><button class="round" data-act="next" aria-label="${t("next")}">${ic("next")}</button><div class="prog"><i style="width:${P.dur ? (P.pos / P.dur) * 100 : 0}%"></i></div></div>` : "";
  const q = $("#q");
  if (q) q.oninput = (e) => { S.q = e.target.value; render(); };
  const dq = $("#dq");
  if (dq) dq.oninput = (e) => { S.drive.q = e.target.value; clearTimeout(S.drive._t); S.drive._t = setTimeout(loadDrive, 300); };
  const zi = $("#zipin");
  if (zi) zi.onchange = () => devPick(zi.files[0]);
  const drop = $("#drop");
  if (drop) {
    drop.ondragover = (e) => { e.preventDefault(); drop.classList.add("over"); };
    drop.ondragleave = () => drop.classList.remove("over");
    drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove("over"); devPick(e.dataTransfer.files[0]); };
  }
}
function go(tab) {
  if (tab === S.tab) return;
  S.tab = tab;
  history.replaceState(null, "", tab === "home" ? location.pathname + location.search : "#" + tab);
  render();
  window.scrollTo({ top: 0 });
}

document.addEventListener("click", async (e) => {
  const el = (s) => e.target.closest(s);
  const x = el("[data-x]");
  if (x && (e.target === x || el("button[data-x]"))) { closeLayer(); return; }
  if (el("[data-href]")) return window.open(el("[data-href]").dataset.href, "_blank", "noopener");
  const fa = el("[data-fact]"); if (fa) return fileAction(fa.dataset.fact, el(".sheet").dataset.file);
  const da = el("[data-dact]"); if (da) return dirAction(da.dataset.dact, el(".sheet").dataset.dir);
  if (el("[data-dirmenu]")) { e.stopPropagation(); return dirMenu(el("[data-dirmenu]").dataset.dirmenu); }
  if (el("[data-trackmenu]")) { e.stopPropagation(); return fileSheet(el("[data-trackmenu]").dataset.trackmenu); }
  const a = el("[data-act]");
  if (a) {
    e.stopPropagation();
    const act = a.dataset.act;
    if (act === "signin") return signinSheet();
    if (act === "google") return signIn();
    if (act === "signout") return signOutNow();
    if (act === "play") return togglePlay();
    if (act === "next") return skip(1);
    if (act === "prev") return skip(-1);
    if (act === "shuffle") { S.player.shuffle = !S.player.shuffle; return render(); }
    if (act === "repeat") { S.player.repeat = !S.player.repeat; return render(); }
    if (act === "seek") { const r = a.getBoundingClientRect(); if (audio.duration) audio.currentTime = ((e.clientX - r.left) / r.width) * audio.duration; return; }
    if (act === "link") return linkTelegram();
    if (act === "unlink") { if (await confirmSheet(t("unlink_q"), t("unlink_s"), t("unlink"))) { try { await api("tg/link", { method: "DELETE" }); stopMusic(); await loadMe(); S.drive.data = null; S.music = null; render(); } catch (err) { toast(errText(err), true); } } return; }
    if (act === "upload") return pickFiles("", false);
    if (act === "upmusic") return pickFiles("audio/*", true);
    if (act === "newfolder") { const n = await ask(t("new_folder"), ""); if (n) { try { await api("drive/folder", { method: "POST", body: { folder: S.drive.folder, name: n } }); await loadDrive(); } catch (err) { toast(errText(err), true); } } return; }
    if (act === "pickzip") return $("#zipin").click();
    if (act === "appinfo") return appInfo();
    if (act === "dev") return go("dev");
    if (act === "admin") return go("admin");
    if (act === "repo") return window.open(CFG.repo, "_blank", "noopener");
    if (act === "issue") return window.open(CFG.repo + "/issues/new/choose", "_blank", "noopener");
    if (act === "devdocs") return window.open(CFG.repo + "/blob/main/docs/APPS.md", "_blank", "noopener");
    if (act === "site") return window.open(CFG.site, "_blank", "noopener");
    if (act === "legacy") return window.open(CFG.legacy, "_blank", "noopener");
    if (act === "install") {
      if (S.installEvt) { S.installEvt.prompt(); S.installEvt = null; return; }
      return sheet(`<h2>${t("install")}</h2><p class="install-ios">${t(/iphone|ipad|ipod/i.test(navigator.userAgent) ? "install_ios" : "install_other")}</p><button class="btn pri" style="width:100%" data-x>${t("ok")}</button>`);
    }
    return;
  }
  if (el("[data-open]")) return openApp(el("[data-open]").dataset.open);
  if (el("[data-delapp]")) {
    const slug = el("[data-delapp]").dataset.delapp;
    if (!(await confirmSheet(t("delete_app_q"), slug, t("delete")))) return;
    try { await api("apps/" + slug, { method: "DELETE" }); toast(t("deleted")); S.dev.mine = null; S.admin.apps = null; await loadApps(); render(); } catch (err) { toast(errText(err), true); }
    return;
  }
  if (el("[data-ban]")) {
    const b = el("[data-ban]"), banned = b.dataset.banned === "1";
    let reason = "";
    if (!banned) { reason = await ask(t("block_q"), "", t("block_s")); if (reason === null) return; }
    try { await api("admin/users/" + b.dataset.ban, { method: "PATCH", body: { banned: !banned, reason } }); S.admin.users = null; render(); } catch (err) { toast(errText(err), true); }
    return;
  }
  if (el("[data-hide]")) {
    const b = el("[data-hide]");
    try { await api("admin/apps/" + b.dataset.hide, { method: "PATCH", body: { hidden: b.dataset.hidden !== "1" } }); S.admin.apps = null; render(); loadApps(); } catch (err) { toast(errText(err), true); }
    return;
  }
  if (el("[data-aud]")) {
    const slug = el("[data-aud]").dataset.aud;
    const app = (S.admin.apps || []).find((x) => x.slug === slug);
    const cur = app && app.audience ? (app.audience.tg || []).join(", ") : "";
    const v = await ask(t("audience"), cur, t("audience_s"));
    if (v === null) return;
    const ids = v.split(/[\s,;]+/).map(Number).filter((n) => Number.isFinite(n) && n > 0);
    try { await api("admin/apps/" + slug, { method: "PATCH", body: { audience: ids.length ? { tg: ids, uid: [] } : null } }); S.admin.apps = null; render(); loadApps(); } catch (err) { toast(errText(err), true); }
    return;
  }
  if (el("[data-atab]")) { S.admin.tab = el("[data-atab]").dataset.atab; return render(); }
  if (el("[data-folder]") && !el("[data-dirmenu]")) { S.drive.folder = el("[data-folder]").dataset.folder; S.drive.data = null; return render(); }
  if (el("[data-file]")) return fileSheet(el("[data-file]").dataset.file);
  if (el("[data-track]")) return playList(S.music, Number(el("[data-track]").dataset.track));
  if (el("[data-tab]")) return go(el("[data-tab]").dataset.tab);
  if (el("[data-cat]")) { S.cat = el("[data-cat]").dataset.cat; return render(); }
  if (el("[data-theme]")) { prefs.theme = el("[data-theme]").dataset.theme; savePrefs(); return render(); }
  if (el("[data-acc]")) { prefs.accent = el("[data-acc]").dataset.acc; savePrefs(); return render(); }
  if (el("[data-lang]")) {
    S.lang = prefs.lang = el("[data-lang]").dataset.lang; savePrefs(); render();
    if (signedIn() && !S.demo) api("me", { method: "PATCH", body: { lang: S.lang } }).catch(() => {});
  }
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && layer().innerHTML) closeLayer(); });
window.addEventListener("dragover", (e) => { if (S.tab === "drive" && linked()) e.preventDefault(); });
window.addEventListener("drop", (e) => { if (S.tab === "drive" && linked() && e.dataTransfer.files.length) { e.preventDefault(); uploadFiles([...e.dataTransfer.files], false); } });
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); S.installEvt = e; });
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyTheme);
window.addEventListener("hashchange", () => { const h = location.hash.slice(1); if (h && h !== S.tab) { S.tab = h; render(); } });

// ===== demo mode (?demo): made-up data, for screenshots and for a look without signing in =====
const DEMO = {
  me: { uid: "demo", name: "Alex Morgan", email: "alex@example.com", photo: null, tg: { name: "Alex" }, admin: true, banned: false },
  apps: [
    ["phototools", "PhotoTools", "Фото-склейки", "🖼", "pink", "create"], ["notes-pro", "Notes Pro", "Заметки", "📝", "gold", "work"],
    ["star-quest", "Star Quest", "Звёздный квест", "🌌", "night", "games"], ["pixel-paint", "Pixel Paint", "Пиксель-арт", "🎨", "violet", "create"],
    ["budget", "Budget", "Бюджет", "💸", "green", "life"], ["json-lab", "JSON Lab", "JSON Lab", "🧪", "teal", "dev"],
    ["chess-mini", "Chess Mini", "Шахматы", "♟️", "slate", "games"], ["habits", "Habits", "Привычки", "✅", "lime", "life"],
  ].map(([slug, en, ru, icon, color, category]) => ({ slug, name: { en, ru }, descr: { en: "A demo app", ru: "Демо-приложение" }, icon, color, category, url: "", size: 180000, updated: 1798300000, mine: slug === "star-quest", private: slug === "habits" })),
  files: [["Photos", 248], ["Documents", 64], ["Projects", 12]].map(([name, n]) => ({ name, n })),
  list: [["Trip to the mountains.zip", "application/zip", 1.4e9], ["Lease agreement.pdf", "application/pdf", 380e3], ["IMG_2041.jpg", "image/jpeg", 3.1e6],
    ["Budget 2027.xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", 92e3], ["Voice note.ogg", "audio/ogg", 1.2e6], ["Presentation.pptx", "application/vnd.ms-powerpoint", 8.4e6]]
    .map(([name, mime, size], i) => ({ id: "f" + i, kind: "drive", name, mime, size, folder: "", created: 1798300000 - i * 86400 * 3, meta: {} })),
  tracks: [["Northern Lights", "Aurora Drive", 248], ["City of Glass", "Neon Harbor", 212], ["Slow Summer", "The Paper Kites Club", 199], ["Run the Night", "Midnight Arcade", 231],
    ["Blue Hour", "Lumen", 275], ["Ocean Floor", "Kite & Compass", 184]].map(([title, performer, duration], i) => ({ id: "t" + i, kind: "music", name: title + ".mp3", mime: "audio/mpeg", size: 6e6, created: 1798300000 - i * 1000, meta: { title, performer, duration } })),
};
async function demoApi(path, method) {
  await new Promise((r) => setTimeout(r, 120));
  if (path === "me") return DEMO.me;
  if (path === "apps") return { apps: DEMO.apps };
  if (path.startsWith("drive?")) return { folder: "", folders: S.drive.folder ? [] : DEMO.files, files: S.drive.folder ? DEMO.list.slice(0, 2) : DEMO.list, usage: { n: 1062, size: 5.05e9 } };
  if (path === "music") return { tracks: DEMO.tracks };
  if (path === "admin/users") return { users: [["Alex Morgan", "alex@example.com", 1062, true, false], ["Sam Lee", "sam@example.com", 34, true, false], ["Jordan Kim", "jordan@example.com", 0, false, false], ["Spam Bot", "bot@example.net", 0, false, true]]
    .map(([name, email, files, tg, banned], i) => ({ uid: "u" + i, name, email, files, tg, banned, apps: i === 0 ? 1 : 0, seen: 1798300000 - i * 86400 * 4, created: 1798000000 })) };
  if (path === "admin/apps") return { apps: DEMO.apps.map((a) => ({ ...a, by: "Alex Morgan", audience: a.private ? { tg: [1], uid: [] } : null, hidden: false })) };
  if (method !== "GET") return { ok: true, url: "#" };
  return {};
}
function demoFrame(a) {
  const dk = isDark();
  return `<!doctype html><meta name="color-scheme" content="${dk ? "dark" : "light"}"><style>body{margin:0;font:15px -apple-system,system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;color:${dk ? "#f5f5f8" : "#0c0c11"}}
  .c{text-align:center;padding:30px}.i{width:96px;height:96px;border-radius:30px;margin:0 auto 18px;background:linear-gradient(140deg,${GR[a.color] || GR.blue});display:grid;place-items:center;font-size:48px;box-shadow:0 14px 34px rgba(20,24,50,.25)}
  h1{margin:0 0 6px;font-size:26px;letter-spacing:-.02em}p{opacity:.65;margin:0}</style><div class="c"><div class="i">${esc(a.icon)}</div><h1>${esc(L(a.name))}</h1><p>${esc(L(a.descr))}</p></div>`;
}

// ===== start =====
if (location.hash.length > 1) S.tab = location.hash.slice(1);
if (!["home", "apps", "drive", "music", "settings", "dev", "admin"].includes(S.tab)) S.tab = "home";
render();
initAuth();
if ("serviceWorker" in navigator && !S.demo && location.protocol === "https:") navigator.serviceWorker.register("/sw.js").catch(() => {});
