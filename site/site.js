// The YanOS website: English or Russian (the page holds both; this picks one and remembers it), and the live demo.
(() => {
  const q = new URLSearchParams(location.search).get("lang");
  const saved = localStorage.getItem("yanos.site.lang");
  const auto = /^(ru|be|kk)/i.test(navigator.language || "") ? "ru" : "en";
  let lang = "en";
  const APP = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? "http://127.0.0.1:8751/" : "https://yanos-app.web.app/";
  const demoUrl = () => APP + "?demo&play&lang=" + lang;
  const set = (l) => {
    lang = l;
    document.documentElement.classList.toggle("ru", l === "ru");
    document.documentElement.lang = l;
    document.title = l === "ru" ? "YanOS — файлы, музыка и приложения. Одна система на всех экранах." : "YanOS — your files, music and apps. One system, every screen.";
    const out = document.getElementById("demo-out");
    if (out) out.href = demoUrl();
    const f = document.querySelector("#demo-box iframe");
    if (f) f.src = demoUrl();
  };
  set(q === "ru" || q === "en" ? q : saved || auto);

  // The live demo: the real app with made-up data, loaded only when asked for.
  const box = document.getElementById("demo-box");
  const start = () => {
    if (box.querySelector("iframe")) return;
    const f = document.createElement("iframe");
    f.title = "YanOS demo";
    f.src = demoUrl();
    f.allow = "fullscreen";
    f.referrerPolicy = "no-referrer";
    box.querySelector(".demo-frame").appendChild(f);
    f.addEventListener("load", () => box.classList.add("live"), { once: true });
  };

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-set]");
    if (b) { localStorage.setItem("yanos.site.lang", b.dataset.set); return set(b.dataset.set); }
    if (e.target.closest("#demo-start")) return start();
    const d = e.target.closest("[data-dev]");
    if (d) {
      document.querySelectorAll("[data-dev]").forEach((x) => { x.classList.toggle("on", x === d); x.setAttribute("aria-selected", x === d); });
      box.classList.toggle("phone", d.dataset.dev === "phone");
      box.classList.toggle("desk", d.dataset.dev === "desk");
      start();
    }
  });
})();
