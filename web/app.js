// YanOS: the app. Plain JavaScript, no build step.
// Sign-in: Google through Firebase Auth. Everything else goes to the YanOS API (worker/src/api.js) with the
// Firebase ID token. Drive and Music keep their files in Telegram; apps run in a sealed frame on another address.
import EN from "./lang/en.js";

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
  site: "https://yanos-os.web.app",
  bot: "yan_os_bot",
  version: "2.2.0",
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
  chev: '<path d="M9 5l7 7-7 7"/>', down: '<path d="M6 9.5l6 6 6-6"/>',
  queue: '<path d="M4 6.5h11M4 11.5h11M4 16.5h7"/><path d="M17 14.5v5.5M17 20a2.2 2.2 0 1 1-2.2-2.2H17V13l3.5-1"/>', lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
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
  expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', shrink: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
  refresh: '<path d="M19.5 10A8 8 0 0 0 5.2 7.2L4 8.5M4 4v4.5h4.5M4.5 14a8 8 0 0 0 14.3 2.8l1.2-1.3M20 20v-4.5h-4.5"/>',
  sparkle: '<path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z"/><path d="M18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
  bookmark: '<path d="M7 3.5h10a1 1 0 0 1 1 1V20l-6-4-6 4V4.5a1 1 0 0 1 1-1z"/>',
  monitor: '<rect x="3" y="4.5" width="18" height="12" rx="2.5"/><path d="M9 20h6M12 16.5V20"/>',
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
const savePrefs = () => { if (!S.demo) localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); };   // the demo never changes your own settings
const S = {
  tab: "home", demo: new URLSearchParams(location.search).has("demo"),
  authReady: false, user: null, me: null, signingIn: false,
  apps: null, collection: [], appSlug: null, cat: "all", q: "", upd: null, updState: null, updHide: false,
  drive: { folder: "", data: null, q: "", loading: false },
  music: null,
  player: { queue: [], i: -1, playing: false, shuffle: false, repeat: false, pos: 0, dur: 0 },
  linkWait: null, installEvt: null, admin: { tab: "users", users: null, apps: null }, dev: { mine: null },
};
// ===== languages: English is built in, the others load when chosen (lang/<code>.js) =====
const LANGS = ["en", "ru", "uk", "pl", "de", "es", "zh"];
const LANG_NAMES = { en: "English", ru: "Русский", uk: "Українська", pl: "Polski", de: "Deutsch", es: "Español", zh: "简体中文" };
const LOCALES = { en: "en-GB", ru: "ru-RU", uk: "uk-UA", pl: "pl-PL", de: "de-DE", es: "es-ES", zh: "zh-CN" };
const STRS = { en: EN };
S.lang = "en";
function guessLang() {
  for (const l of navigator.languages || [navigator.language || ""]) {
    const c = String(l).toLowerCase();
    if (/^(be|kk)/.test(c)) return "ru";
    if (LANGS.includes(c.slice(0, 2))) return c.slice(0, 2);
  }
  return "en";
}
async function useLang(l) {
  if (!LANGS.includes(l)) l = "en";
  if (!STRS[l]) { try { STRS[l] = (await import(`./lang/${l}.js`)).default; } catch { l = "en"; } }
  S.lang = l;
}
const t = (k, ...a) => { const v = (STRS[S.lang] && STRS[S.lang][k]) ?? EN[k] ?? k; return typeof v === "function" ? v(...a) : v; };
const L = (o) => (o && (o[S.lang] || o.en || o.ru || Object.values(o)[0])) || "";
const loc = () => LOCALES[S.lang] || "en-GB";

const signedIn = () => !!(S.me && !S.me.banned);
const linked = () => !!(S.me && S.me.tg);
const isDark = () => prefs.theme === "dark" || (prefs.theme === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
const firstName = () => ((S.me && S.me.name) || (S.user && S.user.displayName) || "").split(" ")[0];
const num = (n) => new Intl.NumberFormat(loc(), { maximumFractionDigits: 1 }).format(n);
const fmtSize = (n) => n >= 1024 * MB ? num(n / 1024 / MB) + " " + t("gb") : n >= MB ? num(n / MB) + " " + t("mb") : Math.max(1, Math.round(n / 1024)) + " " + t("kb");
const fmtTime = (s) => { s = Math.max(0, Math.floor(s || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
const fmtDate = (ts) => new Date(ts * 1000).toLocaleDateString(loc(), { day: "numeric", month: "short", year: new Date(ts * 1000).getFullYear() === new Date().getFullYear() ? undefined : "numeric" });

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
    if (LANGS.includes(q.get("lang"))) await useLang(q.get("lang"));
    if (q.get("tab")) { const [tab, slug] = q.get("tab").split("/"); S.tab = tab; S.appSlug = slug || null; }
    if (q.has("play")) { S.music = DEMO.tracks; Object.assign(S.player, { queue: DEMO.tracks, i: 0, playing: true, pos: 83, dur: 248 }); }
    if (q.has("np") && q.has("play")) { S.np = true; S.npAt = 0; }   // demo: open the player card straight away (for screenshots)
    render(); loadApps(); return;
  }
  try {
    const [{ initializeApp }, A] = await Promise.all([import(FB + "firebase-app.js"), import(FB + "firebase-auth.js")]);
    fba = A;
    auth = A.getAuth(initializeApp(CFG.firebase));
    A.getRedirectResult(auth).catch((e) => toast(t("signin_failed") + " · " + e.code, true));
    A.onAuthStateChanged(auth, async (u) => {
      S.user = u;
      S.drive.data = null; S.music = null; S.dev.mine = null; S.apps = null; S.collection = [];
      if (u) await loadMe(); else S.me = null;
      S.authReady = true;
      render();
      if (signedIn()) loadApps();
    });
  } catch (e) {
    S.authReady = true;
    S.offline = true;
    render();
  }
}
async function signIn() {
  if (S.demo) { S.user = { displayName: "Alex" }; S.me = { ...DEMO.me }; render(); return loadApps(); }
  if (!fba) return toast(t("offline"), true);
  const p = new fba.GoogleAuthProvider();
  p.setCustomParameters({ prompt: "select_account" });
  S.signingIn = true; render();
  try {
    await fba.signInWithPopup(auth, p);
  } catch (e) {
    if (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment") return fba.signInWithRedirect(auth, p);
    if (e.code !== "auth/popup-closed-by-user" && e.code !== "auth/cancelled-popup-request") toast(t("signin_failed") + " · " + e.code, true);
  } finally { S.signingIn = false; render(); }
}
async function signOutNow() {
  stopMusic();
  closeLayer();
  if (S.demo) { S.me = null; S.user = null; S.tab = "home"; return render(); }
  await fba.signOut(auth);
  S.tab = "home";
  history.replaceState(null, "", location.pathname + location.search);
  toast(t("signed_out"));
}
async function loadMe() {
  try {
    S.me = await api("me");
    S.offline = false;
    if (S.me.lang && LANGS.includes(S.me.lang) && !prefs.lang) await useLang(S.me.lang);
  } catch (e) {
    S.me = null;
    S.offline = e.code !== "sign_in";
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
  if (!signedIn()) return;
  try {
    const r = await api("apps");
    S.apps = r.apps;
    S.collection = (r.collection || r.apps.filter((a) => a.saved).map((a) => a.slug)).filter((s) => r.apps.some((a) => a.slug === s));
  } catch { S.apps = S.apps || []; }
  if (["home", "apps", "app", "dev"].includes(S.tab)) render();
}
// My collection: add or take away an app.
async function toggleSaved(slug) {
  const a = (S.apps || []).find((x) => x.slug === slug);
  if (!a) return;
  const on = !a.saved;
  const undo = S.collection.slice();
  a.saved = on;
  S.collection = on ? [slug, ...S.collection.filter((x) => x !== slug)] : S.collection.filter((x) => x !== slug);
  if (navigator.vibrate) navigator.vibrate(8);
  render();
  try {
    await api(`apps/${slug}/collection`, { method: on ? "PUT" : "DELETE" });
    toast(t(on ? "col_added" : "col_removed"));
  } catch (e) { a.saved = !on; S.collection = undo; render(); toast(errText(e), true); }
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
const CATS = ["create", "work", "life", "games", "dev", "apps"];
const hello = () => { const h = new Date().getHours(); return t(h < 5 ? "night" : h < 12 ? "morning" : h < 18 ? "day" : "evening"); };
const spinner = (st = "") => `<div class="boot"${st ? ` style="${st}"` : ""}><div class="spin"></div></div>`;
const needsTg = (k) => (k === "drive" || k === "music") && !linked();
const findApp = (slug) => (S.apps || []).find((a) => a.slug === slug);

function appIcon(a, size) {
  const st = size ? `width:${size}px;height:${size}px;border-radius:${Math.round(size * 0.31)}px` : "";
  const em = size && size > 70 ? `style="font-size:${Math.round(size * 0.5)}px"` : "";
  const inner = a.icon && /\.(png|svg|webp|jpg|jpeg)$/i.test(a.icon) ? `<img src="${esc(a.url + a.icon)}" alt="" loading="lazy">`
    : a.icon ? `<span class="emoji" ${em}>${esc(a.icon)}</span>` : ic("box");
  return `<span class="icon" style="background:${grad(a.color)};${st}">${inner}</span>`;
}
const tile = (a) => `<button class="tile" data-open="${esc(a.slug)}">${appIcon(a)}${a.private ? `<span class="lockdot" title="${esc(t("private_app"))}">${ic("lock")}</span>` : ""}<span>${esc(L(a.name))}</span></button>`;
const getBtn = (a) => a.saved
  ? `<button class="get" data-open="${esc(a.slug)}">${t("open")}</button>`
  : `<button class="get" data-save="${esc(a.slug)}" aria-label="${esc(t("add_col"))}">${ic("plus", "width:15px;height:15px;stroke-width:2.6")} ${t("get")}</button>`;
const storeRow = (a) => `<div class="item tap app-row" data-app="${esc(a.slug)}">${appIcon(a, 54)}
  <div class="tx"><b>${esc(L(a.name))}${a.private ? ` <span class="lock">${ic("lock")}</span>` : ""}</b><span>${esc(L(a.descr) || t("cat_" + a.category))}</span></div>${getBtn(a)}</div>`;
const banner = (a) => `<div class="banner" data-app="${esc(a.slug)}" style="background:${grad(a.color)}">
  <span class="b-art" aria-hidden="true">${appIcon(a, 118)}</span>
  <small>${ic("sparkle", "width:14px;height:14px")} ${t(a.featured ? "featured_app" : "new_app")}</small>
  <h3>${esc(L(a.name))}</h3><p>${esc(L(a.descr))}</p>
  <div class="b-row">${appIcon(a, 42)}<div class="tx"><b>${esc(L(a.name))}</b><span>${t("cat_" + a.category)}</span></div>${getBtn(a)}</div></div>`;

// Before anything else: a Google account.
function welcome() {
  return `<section class="welcome">
    <div class="wl-card glass">
      <img class="wl-logo" src="/icons/icon.svg" alt="" width="88" height="88">
      <h1>YanOS</h1>
      <p class="wl-tag">${t("wl_tag")}</p>
      <ul class="points wl-points">
        <li><span class="dot">${ic("drive")}</span><div><b>${t("wl_p1")}</b><span>${t("wl_p1s")}</span></div></li>
        <li><span class="dot">${ic("apps")}</span><div><b>${t("wl_p2")}</b><span>${t("wl_p2s")}</span></div></li>
        <li><span class="dot">${ic("phone")}</span><div><b>${t("wl_p3")}</b><span>${t("wl_p3s")}</span></div></li>
      </ul>
      <button class="gbtn" data-act="google"${S.signingIn ? " disabled" : ""}>${S.signingIn ? `<span class="spin" style="width:20px;height:20px;border-width:2.5px"></span>` : googleLogo()} ${t("signin_google")}</button>
      <p class="note">${t("wl_note")}</p>
    </div>
    <div class="wl-foot">
      <button class="wl-lang" data-act="langs">${ic("globe")} ${LANG_NAMES[S.lang]}</button>
      <a href="${CFG.site}" target="_blank" rel="noopener">${t("site")}</a>
      <a href="${CFG.repo}" target="_blank" rel="noopener">GitHub</a>
    </div>
  </section>`;
}
function outScreen(kind) {          // banned, or the server can't be reached
  const banned = kind === "banned";
  return `<section class="welcome"><div class="wl-card glass">
    <span class="badge" style="width:72px;height:72px;border-radius:24px;margin:0 auto 16px;background:${grad(banned ? "red" : "slate")}">${ic(banned ? "ban" : "cloud", "width:34px;height:34px")}</span>
    <h1 style="font-size:28px">${t(banned ? "banned" : "offline_t")}</h1><p class="wl-tag">${t(banned ? "banned_s" : "offline")}</p>
    ${banned ? "" : `<button class="btn pri" style="width:100%;margin-bottom:10px" data-act="retry">${ic("refresh", "width:18px;height:18px")} ${t("retry")}</button>`}
    <button class="btn soft" style="width:100%" data-act="signout">${t("signout")}</button></div></section>`;
}
function splash() {
  return `<section class="welcome"><img class="wl-logo pulse" src="/icons/icon.svg" alt="YanOS" width="88" height="88"></section>`;
}

function home() {
  const apps = S.apps || [];
  const col = S.collection.map(findApp).filter(Boolean);
  const tr = S.player.queue[S.player.i];
  let cards;
  if (!linked()) {
    cards = `<div class="card glass" data-tab="drive" style="display:flex;align-items:center;gap:14px;cursor:pointer"><span class="badge" style="background:${grad("tg")}">${ic("tg")}</span>
      <div style="flex:1;min-width:0"><h3>${t("home_tg_t")}</h3><div class="sub">${t("home_tg_s")}</div></div><span class="pill">${ic("lock", "width:12px;height:12px")} ${t("locked")}</span></div>`;
  } else {
    if (!S.drive.data && !S.drive.loading) loadDrive();
    const u = S.drive.data && S.drive.data.usage;
    cards = `<div class="cards">
      <div class="card glass" ${tr ? `data-act="np"` : `data-tab="music"`} style="cursor:pointer;display:flex;gap:14px;align-items:center">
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
  const shelf = !S.apps ? spinner("min-height:120px")
    : col.length ? `<div class="grid glass">${col.map(tile).join("")}<button class="tile" data-tab="apps"><span class="icon add">${ic("plus")}</span><span>${t("add_more")}</span></button></div>`
    : `<div class="card glass hint-card" data-tab="apps" style="cursor:pointer">${ic("bookmark")}<div style="flex:1"><b>${t("col_empty_t")}</b><span>${t(apps.length ? "col_empty_s" : "apps_empty_s")}</span></div><span class="chev">${ic("chev")}</span></div>`;
  return `<section class="screen">
    <div class="hero"><div class="row"><div><h1>${hello()}${firstName() ? ", " + esc(firstName()) : ""}</h1><p>${new Date().toLocaleDateString(loc(), { weekday: "long", day: "numeric", month: "long" })}</p></div>
      <button class="round glass" data-tab="apps" aria-label="${t("search")}">${ic("search")}</button></div></div>
    ${cards}
    <div class="cap">${t("my_collection")}</div>
    ${shelf}
    <div class="cap">${t("featured")}</div>
    <div class="hscroll">
      <div class="feature" data-tab="drive" style="background:${grad("tg")}"><span class="big">${ic(linked() ? "tg" : "lock")}</span><small>${t("f_drive_k")}</small><h3>${t("f_drive_t")}</h3><p>${t("f_drive_s")}</p></div>
      <div class="feature" data-tab="apps" style="background:${grad("violet")}"><span class="big">${ic("apps")}</span><small>${t("f_store_k")}</small><h3>${t("f_store_t")}</h3><p>${t("f_store_s")}</p></div>
      <div class="feature" data-act="${standalone() ? "repo" : "install"}" style="background:${grad("night")}"><span class="big">${ic(standalone() ? "github" : "phone")}</span>
        <small>${t(standalone() ? "f_src_k" : "f_inst_k")}</small><h3>${t(standalone() ? "f_src_t" : "f_inst_t")}</h3><p>${t(standalone() ? "f_src_s" : "f_inst_s")}</p></div>
      <div class="feature" data-tab="dev" style="background:${grad("orange")}"><span class="big">${ic("upload")}</span><small>${t("f_dev_k")}</small><h3>${t("f_dev_t")}</h3><p>${t("f_dev_s")}</p></div>
    </div>
  </section>`;
}

// The App Store: my collection, featured apps, sections.
function appsScreen() {
  const all = S.apps || [];
  const q = S.q.trim().toLowerCase();
  const head = `<div class="hero"><div class="row"><div><h1>${t("store")}</h1><p>${S.apps ? t("apps_count", all.length) : t("loading")}</p></div>
      <div class="row-gap">${S.me && S.me.admin ? `<button class="btn soft sm glass" data-tab="admin">${ic("shield", "width:18px;height:18px")} admin+</button>` : ""}
      <button class="btn soft sm glass" data-tab="dev">${ic("code", "width:18px;height:18px")} ${t("developer")}</button></div></div></div>
    <label class="search glass">${ic("search")}<input id="q" type="search" placeholder="${t("find_app")}" value="${esc(S.q)}" autocomplete="off" enterkeyhint="search"></label>`;
  if (!S.apps) return `<section class="screen">${head}${spinner()}</section>`;
  if (!all.length) return `<section class="screen">${head}<div class="card glass empty"><span class="badge" style="background:${grad("orange")}">${ic("box")}</span><h3>${t("apps_empty_t")}</h3><p>${t("apps_empty_s")}</p><button class="btn pri" data-tab="dev">${t("developer")}</button></div></section>`;
  const cats = ["all", ...CATS.filter((c) => all.some((a) => a.category === c))];
  const chips = cats.length > 2 ? `<div class="chips">${cats.map((k) => `<button class="chip ${S.cat === k ? "on" : ""}" data-cat="${esc(k)}">${t("cat_" + k)}</button>`).join("")}</div>` : "";
  if (q || S.cat !== "all") {
    const list = all.filter((a) => (S.cat === "all" || a.category === S.cat) && (!q || (L(a.name) + " " + L(a.descr) + " " + a.slug).toLowerCase().includes(q)));
    return `<section class="screen">${head}${chips}
      ${list.length ? `<div class="list glass" style="margin-top:6px">${list.map(storeRow).join("")}</div>`
        : `<div class="card glass empty"><span class="badge" style="background:${grad("slate")}">${ic("search")}</span><h3>${t("nothing_found")}</h3><p>${t("nothing_found_s")}</p></div>`}</section>`;
  }
  const col = S.collection.map(findApp).filter(Boolean);
  const feat = all.filter((a) => a.featured);
  const top = (feat.length ? feat : all.slice().sort((a, b) => b.created - a.created)).slice(0, 6);
  const sections = CATS.map((c) => { const xs = all.filter((a) => a.category === c); return xs.length ? `<div class="cap">${t("cat_" + c)}</div><div class="list glass">${xs.map(storeRow).join("")}</div>` : ""; }).join("");
  return `<section class="screen">${head}${chips}
    <div class="cap">${t("my_collection")}${col.length ? " · " + col.length : ""}</div>
    ${col.length ? `<div class="shelf glass">${col.map(tile).join("")}</div>`
      : `<div class="card glass hint-card">${ic("bookmark")}<div><b>${t("col_empty_t")}</b><span>${t("col_empty_s")}</span></div></div>`}
    <div class="cap">${t(feat.length ? "featured" : "new_apps")}</div>
    <div class="hscroll banners">${top.map(banner).join("")}</div>
    ${sections}
  </section>`;
}

// One app, before opening it: how it looks, who made it, what it may do.
function appScreen() {
  const a = findApp(S.appSlug);
  const back = `<button class="btn soft sm glass back" data-tab="apps">${ic("back", "width:18px;height:18px")} ${t("store")}</button>`;
  if (!a) return `<section class="screen">${back}${S.apps ? `<div class="card glass empty"><h3>${t("err_not_found")}</h3></div>` : spinner()}</section>`;
  const c = a.credits || {};
  const stat = (k, v) => `<div class="stat"><span>${k}</span><b>${v}</b></div>`;
  const works = a.needs === "desktop" ? t("w_desktop") : a.needs === "phone" ? t("w_phone") : t("w_any");
  const wide = a.needs === "desktop";
  const src = a.url + "?lang=" + S.lang + "&theme=" + (isDark() ? "dark" : "light") + "&preview=1";
  const preview = (a.shots || []).length
    ? `<div class="hscroll shots">${a.shots.map((p) => `<img src="${esc(a.url + p)}" alt="" loading="lazy">`).join("")}</div>`
    : `<div class="live"><div class="live-frame${wide ? " wide" : ""}">${S.demo ? `<iframe title="" tabindex="-1" aria-hidden="true" sandbox="allow-scripts" srcdoc="${esc(demoFrame(a))}"></iframe>`
        : `<iframe title="" tabindex="-1" aria-hidden="true" loading="lazy" src="${esc(src)}" sandbox="allow-scripts allow-same-origin"></iframe>`}</div>
      <p class="hint">${ic("eye", "width:14px;height:14px;vertical-align:-2px")} ${t("live_preview")}</p></div>`;
  const info = (k, v, href) => `<div class="item kv${href ? " tap" : ""}"${href ? ` data-href="${esc(href)}"` : ""}><span>${k}</span><b>${v}</b>${href ? `<span class="chev">${ic("ext", "width:16px;height:16px")}</span>` : ""}</div>`;
  return `<section class="screen">${back}
    <div class="app-head">${appIcon(a, 112)}<div class="tx"><h1>${esc(L(a.name))}</h1><p>${esc(c.by || t("cat_" + a.category))}${a.private ? ` · <span class="lock">${ic("lock")} ${t("private_app")}</span>` : ""}</p></div>
      <div class="app-actions"><button class="btn pri" data-open="${esc(a.slug)}">${ic("play", "width:16px;height:16px")} ${t("open")}</button>
        <button class="btn soft${a.saved ? " on" : ""}" data-save="${esc(a.slug)}">${ic(a.saved ? "check" : "plus", "width:18px;height:18px")} ${t(a.saved ? "in_col" : "add_col")}</button>
        <button class="round glass" data-full="${esc(a.slug)}" aria-label="${t("open_full")}" title="${t("open_full")}">${ic("expand")}</button></div></div>
    <div class="stats glass">${stat(t("category"), t("cat_" + a.category))}${a.appVersion ? stat(t("version"), esc(a.appVersion)) : stat(t("updated"), new Date(a.updated * 1000).toLocaleDateString(loc(), { day: "numeric", month: "short" }))}${stat(t("size"), fmtSize(a.size))}${stat(t("works_on"), works)}</div>
    <div class="cap">${t("preview")}</div>
    ${preview}
    ${L(a.descr) ? `<div class="cap">${t("about_app")}</div><div class="card glass"><p class="descr">${esc(L(a.descr))}</p></div>` : ""}
    <div class="cap">${t("information")}</div>
    <div class="list glass">
      ${c.by ? info(t("author"), esc(c.by)) : ""}${c.license ? info(t("license"), esc(c.license)) : ""}
      ${c.source && /^https:\/\//.test(c.source) ? info(t("source"), esc(c.source.replace("https://", "")), c.source) : ""}
      ${info(t("updated"), fmtDate(a.updated))}
      <div class="item"><span class="badge" style="background:${grad("green")}">${ic("shield", "width:20px;height:20px")}</span><div class="tx wrap"><b>${t("in_box")}</b><span>${t("privacy_s")}</span></div></div>
    </div>
  </section>`;
}

// Drive and Music need Telegram.
function gate(title) {
  if (!linked()) return `<section class="screen"><div class="hero"><h1>${title}</h1></div>${tgCard()}</section>`;
  return null;
}
function tgCard() {
  return `<div class="tgcard glass">
    <div class="tgicon">${ic("tg")}<span class="lk">${ic("lock")}</span></div>
    <h2>${t("tg_t")}</h2><p>${t("tg_s")}</p>
    <ul class="points">
      <li><span class="dot">${ic("cloud")}</span><div><b>${t("tg_p1")}</b><span>${t("tg_p1s")}</span></div></li>
      <li><span class="dot">${ic("tg")}</span><div><b>${t("tg_p2")}</b><span>${t("tg_p2s", CFG.bot)}</span></div></li>
      <li><span class="dot">${ic("lock")}</span><div><b>${t("tg_p3")}</b><span>${t("tg_p3s")}</span></div></li>
    </ul>
    <button class="btn pri" data-act="link" style="width:100%">${ic("tg")} ${t("tg_link")}</button>
    ${S.linkWait ? `<div class="waiting"><div class="spin" style="width:20px;height:20px;border-width:2.5px"></div><span>${t("tg_waiting")}</span></div>` : ""}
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
  const list = S.music.length ? `<div class="list glass">${S.music.map((f, i) => `<div class="item tap" data-track="${i}">
      ${f.thumb ? `<img class="thumb" src="${esc(f.thumb)}" alt="" loading="lazy">` : `<span class="badge art" style="border-radius:12px;filter:hue-rotate(${(i * 47) % 360}deg)"></span>`}
      <div class="tx"><b style="${tr && tr.id === f.id ? "color:var(--a1)" : ""}">${esc(trackTitle(f))}</b><span>${esc(trackArtist(f))}</span></div>
      <span class="sub">${tr && tr.id === f.id && P.playing ? `<span class="eq"><i></i><i></i><i></i></span>` : fmtTime(f.meta && f.meta.duration)}</span>
      <button class="round" data-trackmenu="${esc(f.id)}" aria-label="${t("more")}">${ic("more", "width:18px;height:18px")}</button></div>`).join("")}</div>`
    : `<div class="card glass empty"><span class="badge" style="background:${grad("pink")}">${ic("music")}</span><h3>${t("music_empty")}</h3><p>${t("music_empty_s", CFG.bot)}</p><button class="btn pri" data-act="upmusic">${ic("upload")} ${t("upload_music")}</button></div>`;
  return `<section class="screen">
    <div class="hero"><div class="row"><div><h1>${t("music")}</h1><p>${t("n_tracks", S.music.length)}</p></div>
      <button class="round pri" data-act="upmusic" aria-label="${t("upload_music")}">${ic("plus")}</button></div></div>
    ${S.music.length ? `<div class="mbtns"><button class="btn pri" data-act="playall">${ic("play")} ${t("play_all")}</button><button class="btn soft" data-act="shuffleall">${ic("shuffle")} ${t("shuffle")}</button></div>` : ""}
    ${list}
  </section>`;
}

// The player: a small glass capsule over the tab bar, and a floating card with the whole player when you tap it.
const cover = (tr, cls) => tr && tr.thumb ? `<img class="${cls}" src="${esc(tr.thumb)}" alt="" draggable="false">` : `<span class="${cls} art"></span>`;
const pct = () => { const P = S.player; return P.dur ? Math.min(100, (P.pos / P.dur) * 100) : 0; };
function miniHtml(tr) {
  const P = S.player;
  return `<div class="mini glass ${P.playing ? "" : "paused"}" data-act="np" role="button" aria-label="${esc(trackTitle(tr))}">${cover(tr, "mart")}
    <div class="t"><b>${esc(trackTitle(tr))}</b><span>${esc(trackArtist(tr))}</span></div>
    <button class="round" data-act="play" aria-label="${t(P.playing ? "pause" : "play")}">${ic(P.playing ? "pause" : "play")}</button>
    <button class="round" data-act="next" aria-label="${t("next")}">${ic("next")}</button><div class="prog"><i id="mprog" style="width:${pct()}%"></i></div></div>`;
}
function npHtml() {
  const P = S.player, tr = P.queue[P.i];
  if (!tr) return "";
  const el = Date.now() - S.npAt;
  const anim = el < 460 ? ` in" style="animation-delay:-${el}ms` : "";
  const next = [];
  if (P.shuffle) { const n0 = nextIndex(); if (n0 >= 0 && n0 !== P.i) next.push(n0); }
  for (let k = 1; next.length < 150 && k < P.queue.length; k++) { if (!P.shuffle && P.i + k >= P.queue.length) break; const j = (P.i + k) % P.queue.length; if (!next.includes(j)) next.push(j); }
  const bg = tr.thumb ? `<img class="np-bg" src="${esc(tr.thumb)}" alt="">` : `<span class="np-bg art"></span>`;
  return `<div class="np-wrap" data-act="npclose"><div class="np${S.npQ ? " q" : ""}${P.playing ? " playing" : ""}${anim}" role="dialog" aria-modal="true" aria-label="${t("now_playing")}">${bg}<div class="np-tint"></div>
    <div class="np-in">
      <div class="np-top" data-npdrag><button class="round" data-act="npclose" aria-label="${t("close")}">${ic("down")}</button><span class="np-grab"></span><button class="round" data-trackmenu="${esc(tr.id)}" aria-label="${t("more")}">${ic("more")}</button></div>
      <div class="np-cover" data-npdrag>${cover(tr, "npc")}</div>
      <div class="np-meta">${cover(tr, "npm")}<div class="tx"><h2>${esc(trackTitle(tr))}</h2><p>${esc(trackArtist(tr))}</p></div></div>
      <div class="np-queue">${next.length ? `<div class="np-cap">${t("up_next")}</div>${next.map((j) => { const f = P.queue[j]; return `<div class="np-row" data-qi="${j}">${cover(f, "qart")}<div class="tx"><b>${esc(trackTitle(f))}</b><span>${esc(trackArtist(f))}</span></div><span class="sub">${fmtTime(f.meta && f.meta.duration)}</span></div>`; }).join("")}` : `<div class="np-cap">${t("up_next_none")}</div>`}</div>
      <div class="np-seek" data-seek role="slider" aria-label="${t("position")}" aria-valuemin="0" aria-valuemax="${Math.round(P.dur || 0)}" aria-valuenow="${Math.round(P.pos)}" tabindex="0"><div class="np-rail"><i id="nptrk" style="width:${pct()}%"></i></div>
        <div class="times"><span id="npcur">${fmtTime(P.pos)}</span><span id="npdur">${fmtTime(P.dur || (tr.meta && tr.meta.duration))}</span></div></div>
      <div class="np-ctl"><button class="round" data-act="prev" aria-label="${t("prev")}">${ic("prev")}</button>
        <button class="round big" data-act="play" aria-label="${t(P.playing ? "pause" : "play")}">${ic(P.playing ? "pause" : "play")}</button>
        <button class="round" data-act="next" aria-label="${t("next")}">${ic("next")}</button></div>
      <div class="np-opts"><button class="round${P.shuffle ? " on" : ""}" data-act="shuffle" aria-pressed="${P.shuffle}" aria-label="${t("shuffle")}">${ic("shuffle")}</button>
        <button class="round${P.repeat ? " on" : ""}" data-act="repeat" aria-pressed="${P.repeat}" aria-label="${t("repeat")}">${ic("repeat")}</button>
        <button class="round${S.npQ ? " on" : ""}" data-act="npq" aria-pressed="${S.npQ}" aria-label="${t("up_next")}">${ic("queue")}</button></div>
    </div></div></div>`;
}
function renderNp() {
  const box = $("#np");
  if (!S.np) { if (box.innerHTML) box.innerHTML = ""; return; }
  const q = box.querySelector(".np-queue"), top = q ? q.scrollTop : 0;
  box.innerHTML = npHtml();
  const q2 = box.querySelector(".np-queue");
  if (q2) q2.scrollTop = top;
}
function openNp() {
  if (S.np || !S.player.queue[S.player.i]) return;
  S.np = true; S.npAt = Date.now(); S.npQ = false;
  history.pushState({ np: 1 }, "", location.href);
  render();
}
function closeNp(fromBack) {
  if (!S.np || S.npClosing) return;
  S.npClosing = true;
  const card = $("#np .np");
  if (card) { card.classList.remove("in"); card.style.animationDelay = ""; card.classList.add("out"); }
  if (!fromBack && history.state && history.state.np) history.back();
  setTimeout(() => { S.np = false; S.npClosing = false; render(); }, card ? 230 : 0);
}
window.addEventListener("popstate", () => { if (S.np && !(history.state && history.state.np)) closeNp(true); });
// Drag the progress line to seek; pull the card down to close it.
(function npGestures() {
  let sk = null, dr = null;
  const ratio = (x) => { const r = sk.rail.getBoundingClientRect(); return Math.min(1, Math.max(0, (x - r.left) / r.width)); };
  const show = (f) => { const P = S.player, a = $("#nptrk"), c = $("#npcur"); if (a) a.style.width = f * 100 + "%"; if (c) c.textContent = fmtTime(f * (P.dur || 0)); };
  document.addEventListener("pointerdown", (e) => {
    const seek = e.target.closest("[data-seek]");
    if (seek && S.player.dur) { sk = { id: e.pointerId, rail: seek.querySelector(".np-rail"), f: 0 }; S.seeking = true; seek.classList.add("on"); try { seek.setPointerCapture(e.pointerId); } catch { /* fine */ } sk.f = ratio(e.clientX); show(sk.f); return; }
    const h = e.target.closest("[data-npdrag]");
    if (h && !e.target.closest("button")) { const card = h.closest(".np"); dr = { id: e.pointerId, y0: e.clientY, card, dy: 0 }; card.style.transition = "none"; }
  });
  document.addEventListener("pointermove", (e) => {
    if (sk && e.pointerId === sk.id) { sk.f = ratio(e.clientX); show(sk.f); return; }
    if (dr && e.pointerId === dr.id) { dr.dy = Math.max(0, e.clientY - dr.y0); dr.card.style.transform = `translateY(${dr.dy}px)`; }
  });
  const end = (e) => {
    if (sk && e.pointerId === sk.id) {
      const f = sk.f; sk = null; S.seeking = false;
      document.querySelectorAll("[data-seek].on").forEach((x) => x.classList.remove("on"));
      if (e.type === "pointerup") { if (S.demo) { S.player.pos = f * S.player.dur; render(); } else if (audio.duration) audio.currentTime = f * audio.duration; }
      return;
    }
    if (dr && e.pointerId === dr.id) {
      const { card, dy } = dr; dr = null;
      card.style.transition = ""; card.style.transform = "";
      if (dy > 110) closeNp(); else if (dy > 4) S.npDragged = Date.now();
    }
  };
  document.addEventListener("pointerup", end);
  document.addEventListener("pointercancel", end);
  document.addEventListener("keydown", (e) => {
    const seek = e.target.closest && e.target.closest("[data-seek]");
    if (!seek || !audio.duration || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    e.preventDefault(); audio.currentTime = Math.max(0, Math.min(audio.duration, audio.currentTime + (e.key === "ArrowLeft" ? -10 : 10)));
  });
})();

function settingsScreen() {
  const row = (g, c, title, sub, tail, act) => `<div class="item${act ? " tap" : ""}"${act ? ` data-act="${act}"` : ""}><span class="badge" style="background:${grad(c)}">${ic(g, "width:20px;height:20px")}</span><div class="tx wrap"><b>${title}</b>${sub ? `<span>${sub}</span>` : ""}</div>${tail}</div>`;
  const chev = `<span class="chev">${ic("chev", "width:18px;height:18px")}</span>`, ext = `<span class="chev">${ic("ext", "width:18px;height:18px")}</span>`;
  const me = S.me;
  const photo = me.photo ? `<img class="avatar" src="${esc(me.photo)}" alt="" referrerpolicy="no-referrer" style="object-fit:cover">` : `<div class="avatar">${esc((firstName() || "?")[0].toUpperCase())}</div>`;
  const upd = S.upd ? t("upd_new", S.upd) : S.updState === "checking" ? t("upd_checking") : S.updState === "latest" ? t("upd_latest") : t("upd_auto");
  return `<section class="screen">
    <div class="hero"><h1>${t("settings")}</h1></div>
    <div class="card glass" style="display:flex;align-items:center;gap:14px">${photo}<div style="flex:1;min-width:0"><h3>${esc(me.name || firstName())}</h3><div class="sub" style="overflow:hidden;text-overflow:ellipsis">${esc(me.email || "Google")}</div></div><button class="btn soft sm" data-act="signout">${t("signout")}</button></div>
    <div class="cap">${t("storage")}</div>
    <div class="list glass">${row("tg", "tg", "Telegram", linked() ? t("tg_on", esc(me.tg.name)) : t("tg_off"),
      linked() ? `<button class="btn soft sm" data-act="unlink">${t("unlink")}</button>` : `<button class="btn pri sm" data-act="link">${t("connect")}</button>`)}</div>
    <div class="cap">${t("appearance")}</div>
    <div class="card glass"><div class="seg" style="margin-bottom:16px">${[["light", t("light")], ["dark", t("dark")], ["auto", t("auto")]].map(([k, l]) => `<button class="${prefs.theme === k ? "on" : ""}" data-theme="${k}">${l}</button>`).join("")}</div>
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px"><b>${t("accent")}</b><div class="swatches" style="flex-wrap:nowrap">${[["", "#3768ff,#7b5cff"], ["sunset", "#ff6a3d,#ff3d8b"], ["mint", "#12b886,#2fb3ff"], ["rose", "#e64980,#be4bdb"], ["amber", "#f08c00,#e8590c"]].map(([k, c]) => `<button class="${prefs.accent === k ? "on" : ""}" data-acc="${k}" style="background:linear-gradient(135deg,${c})" aria-label="${t("accent")} ${k || "blue"}"></button>`).join("")}</div></div></div>
    <div class="cap">${t("general")}</div>
    <div class="list glass">${row("globe", "teal", t("language"), LANG_NAMES[S.lang], chev, "langs")}
      ${row("phone", "night", t("install"), standalone() ? t("installed") : t("install_s"), standalone() ? `<span class="pill ok">${ic("check", "width:12px;height:12px")}</span>` : chev, standalone() ? "" : "install")}
      ${row("code", "orange", t("developer"), t("developer_s"), chev, "dev")}
      ${me.admin ? row("shield", "slate", "admin+", t("admin_s"), chev, "admin") : ""}</div>
    <div class="cap">${t("updates")}</div>
    <div class="list glass">${row("refresh", "blue", "YanOS " + CFG.version, upd, S.upd ? `<button class="btn pri sm" data-act="doupdate">${t("update_now")}</button>`
      : `<button class="btn soft sm" data-act="checkupd"${S.updState === "checking" ? " disabled" : ""}>${t("check")}</button>`)}</div>
    <div class="cap">${t("about")}</div>
    <div class="list glass">${row("github", "slate", t("source"), t("source_s"), ext, "repo")}
      ${row("heart", "pink", t("suggest"), t("suggest_s"), ext, "issue")}
      ${row("star", "blue", t("site"), CFG.site.replace("https://", ""), ext, "site")}</div>
    <p class="note">YanOS ${CFG.version} · MIT</p>
  </section>`;
}

function devScreen() {
  const mine = S.dev.mine;
  if (!mine) loadMine();
  return `<section class="screen">
    <div class="hero"><div class="row"><div><button class="btn soft sm glass" data-tab="apps" style="margin-bottom:14px">${ic("back", "width:18px;height:18px")} ${t("apps")}</button><h1>${t("developer")}</h1><p>${t("dev_s")}</p></div></div></div>
    <div class="drop glass" data-act="pickzip" id="drop"><span class="badge" style="background:${grad("orange")}">${ic("upload")}</span><b>${t("dev_drop")}</b><div class="sub">${t("dev_drop_s")}</div></div>
    <div class="cap">${t("my_apps")}</div>${!mine ? `<div class="boot" style="min-height:120px"><div class="spin"></div></div>` : mine.length ? `<div class="list glass">${mine.map((a) => `<div class="item">
        ${appIcon(a, 40)}<div class="tx"><b>${esc(L(a.name))}</b><span>${esc(a.slug)} · ${fmtSize(a.size)} · ${fmtDate(a.updated)}${a.private ? " · " + t("private_app") : ""}</span></div>
        <button class="round" data-open="${esc(a.slug)}" aria-label="${t("open")}">${ic("play", "width:18px;height:18px")}</button><button class="round" data-delapp="${esc(a.slug)}" aria-label="${t("delete")}">${ic("trash", "width:18px;height:18px")}</button></div>`).join("")}</div>`
      : `<div class="card glass"><div class="sub">${t("my_apps_empty")}</div></div>`}
    <div class="cap">${t("dev_how")}</div>
    <div class="card glass">
      <ol style="margin:0;padding-left:20px;display:grid;gap:8px">${["dev_1", "dev_2", "dev_3", "dev_4"].map((k) => `<li>${t(k)}</li>`).join("")}</ol>
      <div class="code">${esc(`<script src="/_yanos/sdk.js"></script>
<script type="module">
  const { user, theme, lang } = await YanOS.ready();
  await YanOS.storage.set("save", { level: 3 });
</script>`)}</div>
      <div class="code">${esc(`yanos.json
{ "id": "my-app", "version": "1.0",
  "name": { "en": "My app", "de": "Meine App" },
  "description": { "en": "…" }, "icon": "🚀", "color": "violet",
  "category": "work", "screenshots": ["shots/1.png", "shots/2.png"] }`)}</div>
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
      <button class="round" data-feat="${esc(a.slug)}" data-on="${a.featured ? 1 : 0}" aria-label="${t("feature")}" title="${t("feature")}">${ic("star", "width:18px;height:18px" + (a.featured ? ";fill:#f5a524;stroke:#f5a524" : ""))}</button>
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
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  layer().innerHTML = "";
}
function sheet(body) {
  layer().innerHTML = `<div class="sheet-wrap" data-x><div class="sheet glass" role="dialog" aria-modal="true" style="background:var(--glass-strong)"><div class="grab"></div>${body}</div></div>`;
  const f = layer().querySelector("input, textarea");
  if (f) setTimeout(() => f.focus(), 50);
}
function langSheet() {
  sheet(`<h2>${t("language")}</h2><div class="menu">${LANGS.map((l) => `<button data-lang="${l}" class="${S.lang === l ? "on" : ""}" lang="${l}"><span class="lname">${LANG_NAMES[l]}</span>${S.lang === l ? ic("check") : ""}</button>`).join("")}</div>`);
}
// How to put YanOS on the home screen, for the device in hand.
function installSheet() {
  if (S.installEvt) { const ev = S.installEvt; S.installEvt = null; ev.prompt(); return; }
  const ua = navigator.userAgent;
  const ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const iphone = /iPhone|iPod/.test(ua), android = /Android/.test(ua);
  const mac = !ipad && /Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg|Firefox/.test(ua);
  const [dev, steps] = iphone ? ["iPhone", ["ins_ios_1", "ins_ios_2", "ins_ios_3"]] : ipad ? ["iPad", ["ins_ipad_1", "ins_ios_2", "ins_ios_3"]]
    : android ? ["Android", ["ins_and_1", "ins_and_2"]] : mac ? ["Mac", ["ins_mac_1"]] : [t("computer"), ["ins_pc_1", "ins_pc_2"]];
  sheet(`<h2>${t("install")}</h2><p>${t("install_why")}</p>
    <span class="pill">${ic(iphone || android ? "phone" : "monitor", "width:13px;height:13px")} ${esc(dev)}</span>
    <ol class="steps">${steps.map((k, i) => `<li><span class="n">${i + 1}</span><span>${t(k)}</span></li>`).join("")}</ol>
    <button class="btn pri" style="width:100%" data-x>${t("ok")}</button>`);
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
audio.preload = "auto";
audio.hidden = true;
document.body.append(audio);          // a real element in the page: Android keeps it playing when the app is in the background
const URLS = new Map();               // track id -> signed link; a link stays valid for at least six hours
async function trackUrl(tr, fresh) {
  const c = URLS.get(tr.id);
  if (!fresh && c && c.until > Date.now()) return c;
  const r = await api(`drive/${tr.id}/url`);
  const v = { url: r.url, big: r.big, until: Date.now() + 4 * 3600 * 1000 };
  URLS.set(tr.id, v);
  return v;
}
function nextIndex() {
  const P = S.player, n = P.queue.length;
  if (!n) return -1;
  if (P.shuffle) { if (P.nextI == null || P.nextI === P.i) P.nextI = n > 1 ? (P.i + 1 + Math.floor(Math.random() * (n - 1))) % n : P.i; return P.nextI; }
  return P.i + 1 < n ? P.i + 1 : -1;
}
function prefetchNext() {             // the next song's link is ready before this one ends, so the switch needs no network
  if (S.demo) return;
  const j = nextIndex(), tr = j >= 0 && S.player.queue[j];
  if (tr) trackUrl(tr).catch(() => {});
}
function mediaMeta(tr) {
  if (!("mediaSession" in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({ title: trackTitle(tr), artist: trackArtist(tr), album: "YanOS",
    artwork: tr.thumb ? [{ src: tr.thumb, sizes: "320x320", type: "image/jpeg" }] : [{ src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" }] });
}
function mediaPos() {
  if (!("mediaSession" in navigator) || !navigator.mediaSession.setPositionState || !(audio.duration > 0) || !isFinite(audio.duration)) return;
  try { navigator.mediaSession.setPositionState({ duration: audio.duration, position: Math.min(audio.currentTime, audio.duration), playbackRate: audio.playbackRate || 1 }); } catch { /* not supported */ }
}
function playList(list, i) {
  S.player.queue = list.slice();
  S.player.i = i;
  S.player.nextI = null;
  playCurrent();
}
async function playCurrent() {
  const P = S.player, tr = P.queue[P.i];
  if (!tr) return;
  P.pos = 0; P.dur = (tr.meta && tr.meta.duration) || 0; P.playing = true; P.retry = 0;
  mediaMeta(tr);
  render();
  if (S.demo) return;
  try {
    const cached = URLS.get(tr.id);
    const { url, big } = cached && cached.until > Date.now() ? cached : await trackUrl(tr);
    if (P.queue[P.i] !== tr) return;              // another song was picked meanwhile
    if (big) { P.playing = false; render(); return toast(t("big_file"), true); }
    audio.src = url;
    await audio.play();
    prefetchNext();
  } catch (e) { if (P.queue[P.i] === tr) { P.playing = false; render(); } if (e.name !== "AbortError" && e.name !== "NotAllowedError") toast(errText(e), true); }
}
function togglePlay() {
  const P = S.player;
  if (P.i < 0) { if (S.music && S.music.length) playList(S.music, 0); return; }
  if (S.demo) { P.playing = !P.playing; return render(); }
  if (!audio.src) return playCurrent();
  if (audio.paused) audio.play().catch(() => {}); else audio.pause();
}
function skip(d) {
  const P = S.player;
  if (!P.queue.length) return;
  if (d < 0 && audio.currentTime > 4) { audio.currentTime = 0; return; }
  if (d > 0) { const j = nextIndex(); P.i = j >= 0 ? j : 0; } else P.i = (P.i - 1 + P.queue.length) % P.queue.length;
  P.nextI = null;
  playCurrent();
}
function stopMusic() { audio.pause(); audio.removeAttribute("src"); S.player = { ...S.player, queue: [], i: -1, playing: false }; S.np = false; }
audio.addEventListener("play", () => { S.player.playing = true; if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "playing"; render(); });
audio.addEventListener("pause", () => { S.player.playing = false; if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "paused"; render(); });
audio.addEventListener("loadedmetadata", mediaPos);
audio.addEventListener("seeked", mediaPos);
audio.addEventListener("ended", () => {
  const P = S.player;
  if (P.repeat) { audio.currentTime = 0; audio.play().catch(() => {}); return; }
  if (nextIndex() >= 0) skip(1); else { P.playing = false; render(); }
});
audio.addEventListener("error", async () => {     // a link that stopped working: get a fresh one and carry on from the same second
  const P = S.player, tr = P.queue[P.i];
  if (!tr || S.demo || !audio.getAttribute("src") || P.retry >= 2) return;
  P.retry++;
  const at = P.pos;
  try { const { url } = await trackUrl(tr, true); audio.src = url; audio.currentTime = at; await audio.play(); } catch { /* the error toast came already */ }
});
audio.addEventListener("timeupdate", () => {
  const P = S.player; P.pos = audio.currentTime; P.dur = audio.duration || P.dur;
  if (document.hidden || S.seeking) return;
  const w = pct() + "%";
  const a = $("#nptrk"), b = $("#npcur"), c = $("#mprog"), d = $("#npdur");
  if (a) a.style.width = w; if (c) c.style.width = w; if (b) b.textContent = fmtTime(P.pos); if (d && P.dur) d.textContent = fmtTime(P.dur);
});
if ("mediaSession" in navigator) {
  const h = (a, f) => { try { navigator.mediaSession.setActionHandler(a, f); } catch { /* this action isn't supported here */ } };
  h("play", () => audio.play());
  h("pause", () => audio.pause());
  h("previoustrack", () => skip(-1));
  h("nexttrack", () => skip(1));
  h("stop", () => audio.pause());
  h("seekto", (d) => { if (d.seekTime != null) { audio.currentTime = d.seekTime; mediaPos(); } });
  h("seekbackward", (d) => { audio.currentTime = Math.max(0, audio.currentTime - (d.seekOffset || 10)); mediaPos(); });
  h("seekforward", (d) => { audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + (d.seekOffset || 10)); mediaPos(); });
}

// ===== the app box: an app runs in a sealed frame on another address =====
function openApp(slug, full) {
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
      <button class="round" data-act="full" aria-label="${t("full_screen")}" title="${t("full_screen")}">${ic("expand")}</button>
      <button class="round" data-act="appinfo" aria-label="${t("about_app")}">${ic("info")}</button><button class="round" data-x aria-label="${t("close")}">${ic("close")}</button></header>
    ${a.needs === "desktop" && matchMedia("(max-width: 700px)").matches ? `<div class="waiting" style="margin:0 12px 8px;background:var(--fill)">${ic("info", "width:18px;height:18px")}<span>${t("needs_desktop")}</span></div>` : ""}
    ${frame}
    <div class="fullbar glass"><button class="round" data-act="full" aria-label="${t("exit_full")}" title="${t("exit_full")}">${ic("shrink", "width:20px;height:20px")}</button><button class="round" data-x aria-label="${t("close")}">${ic("close", "width:20px;height:20px")}</button></div></div></div>`;
  if (full) setFull(true);
}
// Full screen: the app takes the whole window; where the browser allows it, the whole display.
function setFull(on) {
  const box = layer().querySelector(".box");
  if (!box) return;
  box.classList.toggle("full", on);
  const fs = document.fullscreenElement || document.webkitFullscreenElement;
  if (on && !fs) { const go = box.requestFullscreen || box.webkitRequestFullscreen; if (go) Promise.resolve(go.call(box, { navigationUI: "hide" })).catch(() => {}); }
  if (!on && fs) { const ex = document.exitFullscreen || document.webkitExitFullscreen; if (ex) Promise.resolve(ex.call(document)).catch(() => {}); }
}
const fsChange = () => { if (!(document.fullscreenElement || document.webkitFullscreenElement)) { const b = layer().querySelector(".box.full"); if (b && b.dataset.fs) b.classList.remove("full"); } else { const b = layer().querySelector(".box.full"); if (b) b.dataset.fs = "1"; } };
document.addEventListener("fullscreenchange", fsChange);
document.addEventListener("webkitfullscreenchange", fsChange);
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
  const d = e.data;
  if (!d || d.yanos !== "sdk" || e.origin !== CFG.apps) return;
  if ([...document.querySelectorAll(".live iframe")].some((f) => f.contentWindow === e.source)) {   // a preview in the store: it gets nothing of yours
    if (d.id) e.source.postMessage({ yanos: "sdk-reply", id: d.id, ok: true, result: d.method === "hello" ? { user: { name: "Guest", lang: S.lang }, lang: S.lang, theme: isDark() ? "dark" : "light", preview: true } : d.method === "storage.get" ? null : { ok: true } }, e.origin);
    return;
  }
  const fr = document.querySelector(".win iframe");
  if (!fr || e.source !== fr.contentWindow || !S.openApp) return;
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
      slug: $("#as").value.trim().toLowerCase(), name: { ...name, ru: nm.ru || nm.en, en: nm.en || nm.ru },
      descr: d && d !== L(descr) ? { ...descr, [S.lang]: d, en: descr.en || d } : descr,
      icon: $("#ai").value.trim() || iconFile || "", color: $("#ac").value, category: $("#acat").value,
      needs: man.needs === "desktop" || man.needs === "phone" ? man.needs : null, credits: man.credits || null,
      shots: Array.isArray(man.screenshots) ? man.screenshots.map(String).filter((x) => files.some((f) => f.path === x)).slice(0, 6) : [],
      appVersion: typeof man.version === "string" || typeof man.version === "number" ? String(man.version).slice(0, 20) : null,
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
  if (document.hidden) { S.dirty = true; return; }     // in the background only the music runs; the screen is drawn on return
  S.dirty = false;
  applyTheme();
  const out = !S.authReady || !signedIn();
  document.body.classList.toggle("out", out);
  const main = $("#main");
  if (out) {
    main.innerHTML = !S.authReady ? splash() : S.me && S.me.banned ? outScreen("banned") : S.user && S.offline ? outScreen("offline") : welcome();
    $("#mini").innerHTML = ""; $("#np").innerHTML = "";
    return;
  }
  const screens = { home, apps: appsScreen, app: appScreen, drive: driveScreen, music: musicScreen, settings: settingsScreen, dev: devScreen, admin: adminScreen };
  const keep = document.activeElement && document.activeElement.id;
  const caret = keep && document.activeElement.selectionStart;
  main.innerHTML = (screens[S.tab] || home)();
  const since = Date.now() - S.navAt;
  if (since < 340) { const sc = main.querySelector(".screen"); if (sc) { sc.classList.add("enter"); sc.style.animationDelay = `-${since}ms`; } }
  if (keep && (keep === "q" || keep === "dq")) { const n = $("#" + keep); if (n) { n.focus(); try { n.setSelectionRange(caret, caret); } catch { /* not text */ } } }
  renderBar();
  $("#railme").innerHTML = `<div class="item" style="padding:10px">${S.me.photo ? `<img class="avatar" src="${esc(S.me.photo)}" alt="" referrerpolicy="no-referrer" style="width:38px;height:38px;object-fit:cover">` : `<div class="avatar" style="width:38px;height:38px;font-size:16px">${esc((firstName() || "?")[0])}</div>`}<div class="tx"><b>${esc(S.me.name || "")}</b><span>${linked() ? "Google · Telegram" : "Google"}</span></div></div>`;
  const P = S.player, tr = P.queue[P.i];
  $("#mini").innerHTML = tr && !S.np && !(S.tab === "home" && linked()) ? miniHtml(tr) : "";
  renderNp();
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

// The tab bar: icons with their names under them, a glass lens behind the open tab. Slide a finger along it to switch.
let barSig = "";
const tabName = (k, l) => (STRS[S.lang] && STRS[S.lang]["tab_" + k]) || t(l);   // a shorter word where the full one doesn't fit a tab
const navHtml = () => TABS.map(([k, l, g]) => `<button data-tab="${k}" aria-label="${esc(t(l) + (needsTg(k) ? " · " + t("needs_tg") : ""))}"><span class="ico">${ic(g)}${needsTg(k) ? `<span class="lk">${ic("lock")}</span>` : ""}</span><span class="lb">${tabName(k, l)}</span></button>`).join("");
function renderBar() {
  const bar = $("#bar"), rail = $("#railnav");
  const sig = S.lang + linked();
  if (sig !== barSig) { bar.innerHTML = `<i class="lens" aria-hidden="true"></i>` + navHtml(); rail.innerHTML = navHtml(); barSig = sig; requestAnimationFrame(fitLabels); }
  const cur = { dev: "apps", admin: "apps", app: "apps" }[S.tab] || S.tab;
  bar.style.setProperty("--i", Math.max(0, TABS.findIndex(([k]) => k === cur)));
  for (const b of document.querySelectorAll("#bar button, #railnav button")) {
    const on = b.dataset.tab === cur;
    b.classList.toggle("on", on);
    if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
  }
}
// Like iOS: a name too long for its tab gets a little smaller instead of being cut.
function fitLabels() {
  for (const lb of document.querySelectorAll("#bar .lb")) {
    lb.style.fontSize = "";
    let f = parseFloat(getComputedStyle(lb).fontSize);
    // scrollWidth is rounded, so a name 0.4 px too wide still got an ellipsis; measure the text itself.
    const r = document.createRange();
    r.selectNodeContents(lb);
    const room = () => lb.getBoundingClientRect().width - 2.5;
    while (r.getBoundingClientRect().width > room() && f > 8.5) { f -= 0.5; lb.style.fontSize = f + "px"; }
  }
}
let fitT;
window.addEventListener("resize", () => { clearTimeout(fitT); fitT = setTimeout(fitLabels, 150); });
if (document.fonts) document.fonts.ready.then(() => fitLabels());
(function scrub() {
  const bar = $("#bar");
  let d = null;
  const slot = (x) => Math.min(TABS.length - 1, Math.max(0, Math.floor((x - d.r.left - 5) / d.w)));
  const move = (x) => {
    bar.style.setProperty("--x", Math.min(d.r.width - 10 - d.w, Math.max(0, x - d.r.left - 5 - d.w / 2)) + "px");
    const i = slot(x);
    if (i !== d.hot) {
      d.hot = i;
      bar.querySelectorAll("button").forEach((b, j) => b.classList.toggle("hot", j === i));
      if (navigator.vibrate) navigator.vibrate(4);
    }
  };
  const pickUp = (x) => {                // the lens lifts under the finger, like on iOS
    if (!d || d.moved) return;
    d.moved = true;
    try { bar.setPointerCapture(d.id); } catch { /* fine without */ }
    bar.classList.add("drag");
    move(x);
  };
  bar.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const r = bar.getBoundingClientRect();
    d = { r, w: (r.width - 10) / TABS.length, x0: e.clientX, x: e.clientX, id: e.pointerId, moved: false, hot: -1 };
    d.hold = setTimeout(() => d && pickUp(d.x), e.pointerType === "mouse" ? 400 : 220);
    bar.classList.add("press");
  });
  bar.addEventListener("pointermove", (e) => {
    if (!d || e.pointerId !== d.id) return;
    d.x = e.clientX;
    if (!d.moved) { if (Math.abs(e.clientX - d.x0) < 6) return; clearTimeout(d.hold); pickUp(e.clientX); }
    move(e.clientX);
  });
  const end = (e) => {
    if (!d || e.pointerId !== d.id) return;
    const { moved, hot } = d;
    clearTimeout(d.hold);
    d = null;
    bar.classList.remove("press", "drag");
    bar.querySelectorAll(".hot").forEach((b) => b.classList.remove("hot"));
    if (moved && e.type === "pointerup" && hot >= 0) { S.barPicked = Date.now(); go(TABS[hot][0]); }
  };
  bar.addEventListener("pointerup", end);
  bar.addEventListener("pointercancel", end);
  bar.addEventListener("lostpointercapture", end);
})();

// Feel like an app, not a page: no long-press menus, no text picking outside the fields, no pinch zoom, no dragging pictures away.
const editable = (n) => n && n.closest && n.closest("input, textarea, select, [contenteditable], .selectable");
document.addEventListener("contextmenu", (e) => { if (!editable(e.target)) e.preventDefault(); });
document.addEventListener("selectstart", (e) => { if (!editable(e.target)) e.preventDefault(); });
document.addEventListener("dragstart", (e) => { if (e.target.closest && e.target.closest("img, a")) e.preventDefault(); });
document.addEventListener("gesturestart", (e) => e.preventDefault());

function go(tab, slug) {
  if (tab === S.tab && (tab !== "app" || slug === S.appSlug)) { window.scrollTo({ top: 0, behavior: "smooth" }); return; }
  S.tab = tab;
  S.navAt = Date.now();
  if (tab === "app") S.appSlug = slug;
  history.replaceState(null, "", tab === "home" ? location.pathname + location.search : "#" + tab + (tab === "app" ? "/" + slug : ""));
  render();
  window.scrollTo({ top: 0 });
}

// ===== updates: the app is network-first, so a reload brings the newest files; this says when there is one =====
const newer = (a, b) => { const x = String(a).split(".").map(Number), y = String(b).split(".").map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
let lastCheck = 0;
async function checkUpdate(manual) {
  lastCheck = Date.now();
  if (manual) { S.updState = "checking"; render(); }
  try {
    const v = S.demo ? CFG.version : (await (await fetch("/version.json?t=" + Date.now(), { cache: "no-store" })).json()).version;
    if (newer(v, CFG.version)) { S.upd = v; S.updState = null; } else S.updState = manual ? "latest" : S.updState;
  } catch { S.updState = null; if (manual) toast(t("offline"), true); }
  render();
}
async function applyUpdate() {
  toast(t("updating"));
  try { const reg = navigator.serviceWorker && (await navigator.serviceWorker.getRegistration()); if (reg) await reg.update(); } catch { /* reload anyway */ }
  try { for (const k of await caches.keys()) await caches.delete(k); } catch { /* reload anyway */ }
  location.reload();
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) return;
  if (S.dirty) render();
  if (Date.now() - lastCheck > 3 * 3600 * 1000) checkUpdate(false);
});

document.addEventListener("click", async (e) => {
  const el = (s) => e.target.closest(s);
  const x = el("[data-x]");
  if (x && (e.target === x || el("button[data-x]"))) { closeLayer(); return; }
  if (el("[data-href]")) return window.open(el("[data-href]").dataset.href, "_blank", "noopener");
  const fa = el("[data-fact]"); if (fa) return fileAction(fa.dataset.fact, el(".sheet").dataset.file);
  const da = el("[data-dact]"); if (da) return dirAction(da.dataset.dact, el(".sheet").dataset.dir);
  if (el("[data-dirmenu]")) { e.stopPropagation(); return dirMenu(el("[data-dirmenu]").dataset.dirmenu); }
  if (el("[data-trackmenu]")) { e.stopPropagation(); return fileSheet(el("[data-trackmenu]").dataset.trackmenu); }
  if (el("[data-qi]")) { S.player.i = Number(el("[data-qi]").dataset.qi); S.player.nextI = null; return playCurrent(); }
  const a = el("[data-act]");
  if (a) {
    e.stopPropagation();
    const act = a.dataset.act;
    if (act === "signin" || act === "google") return signIn();
    if (act === "retry") { S.authReady = false; render(); await loadMe(); S.authReady = true; render(); return loadApps(); }
    if (act === "langs") return langSheet();
    if (act === "full") { const b = layer().querySelector(".box"); return setFull(!(b && b.classList.contains("full"))); }
    if (act === "checkupd") return checkUpdate(true);
    if (act === "doupdate") return applyUpdate();
    if (act === "np") return openNp();
    if (act === "npclose") { if (e.target.closest(".np") && !e.target.closest("button")) return; if (Date.now() - (S.npDragged || 0) < 300) return; return closeNp(); }
    if (act === "npq") { S.npQ = !S.npQ; return render(); }
    if (act === "playall") { S.player.shuffle = false; return playList(S.music, 0); }
    if (act === "shuffleall") { S.player.shuffle = true; S.player.nextI = null; return playList(S.music, Math.floor(Math.random() * S.music.length)); }
    if (act === "signout") return signOutNow();
    if (act === "play") return togglePlay();
    if (act === "next") return skip(1);
    if (act === "prev") return skip(-1);
    if (act === "shuffle") { S.player.shuffle = !S.player.shuffle; S.player.nextI = null; prefetchNext(); return render(); }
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
    if (act === "install") return installSheet();
    return;
  }
  if (el("[data-open]")) return openApp(el("[data-open]").dataset.open);
  if (el("[data-full]")) return openApp(el("[data-full]").dataset.full, true);
  if (el("[data-save]")) return toggleSaved(el("[data-save]").dataset.save);
  if (el("[data-app]")) return go("app", el("[data-app]").dataset.app);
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
  if (el("[data-feat]")) {
    const b = el("[data-feat]");
    try { await api("admin/apps/" + b.dataset.feat, { method: "PATCH", body: { featured: b.dataset.on !== "1" } }); S.admin.apps = null; render(); loadApps(); } catch (err) { toast(errText(err), true); }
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
    await useLang(el("[data-lang]").dataset.lang);
    prefs.lang = S.lang; savePrefs(); closeLayer(); barSig = ""; render();
    if (signedIn() && !S.demo) api("me", { method: "PATCH", body: { lang: S.lang } }).catch(() => {});
  }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && S.np && !layer().innerHTML) return closeNp();
  if (e.key !== "Escape" || !layer().innerHTML) return;
  const b = layer().querySelector(".box.full");
  if (b && !document.fullscreenElement) return setFull(false);
  if (!b) closeLayer();
});
window.addEventListener("dragover", (e) => { if (S.tab === "drive" && linked()) e.preventDefault(); });
window.addEventListener("drop", (e) => { if (S.tab === "drive" && linked() && e.dataTransfer.files.length) { e.preventDefault(); uploadFiles([...e.dataTransfer.files], false); } });
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); S.installEvt = e; });
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyTheme);
const fromHash = () => { const [tab, slug] = decodeURIComponent(location.hash.slice(1)).split("/"); return { tab: TABS.some(([k]) => k === tab) || ["dev", "admin", "app"].includes(tab) ? tab : "home", slug: slug || null }; };
window.addEventListener("hashchange", () => { const h = fromHash(); if (h.tab !== S.tab || h.slug !== S.appSlug) { S.tab = h.tab; S.appSlug = h.slug; render(); } });

// ===== demo mode (?demo): made-up data, for screenshots and for a look without signing in =====
const DEMO_DESCR = {
  phototools: "Collages, frames and quick edits for your photos, right in the browser.", "notes-pro": "Notes with folders, checklists and search.",
  "star-quest": "A calm space puzzle: connect the stars into constellations.", "pixel-paint": "Draw pixel art and export it as PNG.",
  budget: "Track spending by category and see where the month went.", "json-lab": "Format, validate and compare JSON.",
  "chess-mini": "Quick chess against a friend on one screen.", habits: "Build habits with streaks and gentle reminders.",
};
let demoCol = ["phototools", "budget", "pixel-paint", "habits", "notes-pro"];
const DEMO = {
  me: { uid: "demo", name: "Alex Morgan", email: "alex@example.com", photo: null, tg: { name: "Alex" }, admin: true, banned: false },
  apps: [
    ["phototools", "PhotoTools", "Фото-склейки", "🖼", "pink", "create"], ["notes-pro", "Notes Pro", "Заметки", "📝", "gold", "work"],
    ["star-quest", "Star Quest", "Звёздный квест", "🌌", "night", "games"], ["pixel-paint", "Pixel Paint", "Пиксель-арт", "🎨", "violet", "create"],
    ["budget", "Budget", "Бюджет", "💸", "green", "life"], ["json-lab", "JSON Lab", "JSON Lab", "🧪", "teal", "dev"],
    ["chess-mini", "Chess Mini", "Шахматы", "♟️", "slate", "games"], ["habits", "Habits", "Привычки", "✅", "lime", "life"],
  ].map(([slug, en, ru, icon, color, category], i) => ({ slug, name: { en, ru }, descr: { en: DEMO_DESCR[slug] || "A demo app", ru: "Демо-приложение" }, icon, color, category, url: "", size: 180000 + i * 91000,
      created: 1798300000 - i * 86400, updated: 1798300000 - i * 3600, mine: slug === "star-quest", private: slug === "habits", featured: ["phototools", "star-quest", "budget"].includes(slug),
      appVersion: ["1.5", "2.0", "1.1", "3.2", "1.0", "0.9", "1.4", "2.1"][i], shots: [], credits: { by: slug === "phototools" ? "Marat" : "YanOS Labs", license: "MIT" }, needs: slug === "json-lab" ? "desktop" : null })),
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
  if (path === "apps") return { apps: DEMO.apps.map((a) => ({ ...a, saved: demoCol.includes(a.slug) })), collection: demoCol };
  if (/^apps\/[\w-]+\/collection$/.test(path)) { const slug = path.split("/")[1]; demoCol = method === "PUT" ? [slug, ...demoCol.filter((x) => x !== slug)] : demoCol.filter((x) => x !== slug); return { ok: true }; }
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
({ tab: S.tab, slug: S.appSlug } = fromHash());
await useLang(LANGS.includes(prefs.lang) ? prefs.lang : guessLang());
render();
initAuth();
if ("serviceWorker" in navigator && !S.demo && location.protocol === "https:") navigator.serviceWorker.register("/sw.js").catch(() => {});
setTimeout(() => checkUpdate(false), 6000);
