// The YanOS website: seven languages, a light / dark / automatic theme, and the live demo.
// English is in the page itself; other languages come from /lang/<code>.json.
(() => {
  const LANGS = ["en", "ru", "uk", "pl", "de", "es", "zh"];
  const root = document.documentElement;
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
  const guess = () => {
    for (const l of navigator.languages || [navigator.language || "en"]) {
      const c = String(l).toLowerCase().slice(0, 2);
      if (c === "be" || c === "kk") return "ru";
      if (LANGS.includes(c)) return c;
    }
    return "en";
  };
  const q = new URLSearchParams(location.search).get("lang");
  let lang = LANGS.includes(q) ? q : LANGS.includes(store.get("yanos.site.lang")) ? store.get("yanos.site.lang") : guess();
  let theme = ["light", "dark"].includes(store.get("yanos.site.theme")) ? store.get("yanos.site.theme") : "auto";
  const setTheme = () => { if (theme === "auto") delete root.dataset.theme; else root.dataset.theme = theme; };
  setTheme();
  if (lang !== "en") { root.classList.add("wait"); setTimeout(() => root.classList.remove("wait"), 1500); }   // no flash of English

  const dict = {};
  const load = (l) => dict[l] || (dict[l] = fetch(`/lang/${l}.json`).then((r) => r.json()));
  const dark = () => theme === "dark" || (theme === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  const APP = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? "http://127.0.0.1:8751/" : "https://yanos-app.web.app/";
  const demoUrl = () => APP + "?demo&play&lang=" + lang + (dark() ? "&dark" : "");
  let T = {};

  function themeButton() {
    const b = document.getElementById("theme");
    if (!b) return;
    const label = T["theme_" + theme] || ("Theme: " + theme);
    b.setAttribute("aria-label", label); b.title = label;
    b.querySelector("use").setAttribute("href", "#t-" + theme);
  }
  function refreshDemo() {
    const out = document.getElementById("demo-out");
    if (out) out.href = demoUrl();
    const f = document.querySelector("#demo-box iframe");
    if (f && f.src !== demoUrl()) f.src = demoUrl();
  }
  async function apply(l) {
    try { T = await load(l); } catch { T = {}; l = "en"; }
    lang = l;
    for (const el of document.querySelectorAll("[data-t]")) if (T[el.dataset.t] != null) el.innerHTML = T[el.dataset.t];
    for (const el of document.querySelectorAll("[data-t-alt]")) if (T[el.dataset.tAlt] != null) el.alt = T[el.dataset.tAlt];
    for (const el of document.querySelectorAll("[data-shot]")) el.src = `/img/${el.dataset.shot}-${l}.jpg`;
    root.lang = l === "zh" ? "zh-Hans" : l;
    if (T.title) document.title = T.title;
    const btn = document.getElementById("langbtn"), list = document.getElementById("langlist");
    if (btn) {
      const cur = list.querySelector(`[data-lang="${l}"]`);
      document.getElementById("langname").textContent = cur ? cur.textContent : "English";
      btn.setAttribute("aria-label", T.lang || "Language"); list.setAttribute("aria-label", T.lang || "Language");
      for (const o of list.querySelectorAll("[data-lang]")) {
        const on = o.dataset.lang === l;
        o.setAttribute("aria-selected", on);
        const mark = o.querySelector("svg");
        if (on && !mark) o.insertAdjacentHTML("beforeend", '<svg class="i" aria-hidden="true"><use href="#check"/></svg>');
        if (!on && mark) mark.remove();
      }
    }
    themeButton(); refreshDemo();
    root.classList.remove("wait");
  }

  document.addEventListener("DOMContentLoaded", () => {
    apply(lang);
    const box = document.getElementById("demo-box");
    const start = () => {
      if (box.querySelector("iframe")) return;
      const f = document.createElement("iframe");
      f.title = "YanOS demo"; f.src = demoUrl(); f.allow = "fullscreen"; f.referrerPolicy = "no-referrer";
      box.querySelector(".demo-frame").appendChild(f);
      f.addEventListener("load", () => box.classList.add("live"), { once: true });
    };
    // The language menu is the site's own, not the system list: it looks the same on every phone and computer.
    const btn = document.getElementById("langbtn"), list = document.getElementById("langlist");
    const openMenu = (on) => {
      list.hidden = !on; btn.setAttribute("aria-expanded", on);
      if (on) (list.querySelector('[aria-selected="true"]') || list.querySelector("button")).focus();
    };
    btn.addEventListener("click", () => openMenu(list.hidden));
    list.addEventListener("click", (e) => {
      const o = e.target.closest("[data-lang]");
      if (!o) return;
      store.set("yanos.site.lang", o.dataset.lang); apply(o.dataset.lang); openMenu(false); btn.focus();
    });
    list.addEventListener("keydown", (e) => {
      const items = [...list.querySelectorAll("button")], i = items.indexOf(document.activeElement);
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); items[(i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length].focus(); }
    });
    document.addEventListener("pointerdown", (e) => { if (!list.hidden && !e.target.closest(".langmenu")) openMenu(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !list.hidden) { openMenu(false); btn.focus(); } });
    document.addEventListener("click", (e) => {
      if (e.target.closest("#theme")) {
        theme = { auto: "light", light: "dark", dark: "auto" }[theme];
        theme === "auto" ? store.set("yanos.site.theme", "") : store.set("yanos.site.theme", theme);
        setTheme(); themeButton(); refreshDemo();
        return;
      }
      if (e.target.closest("#demo-start")) return start();
      const d = e.target.closest("[data-dev]");
      if (d) {
        document.querySelectorAll("[data-dev]").forEach((x) => { x.classList.toggle("on", x === d); x.setAttribute("aria-selected", x === d); });
        box.classList.toggle("phone", d.dataset.dev === "phone");
        box.classList.toggle("desk", d.dataset.dev === "desk");
        start();
      }
    });
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { if (theme === "auto") refreshDemo(); });
  });
})();
