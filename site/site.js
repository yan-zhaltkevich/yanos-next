// The YanOS website: English or Russian. The page holds both; this picks one and remembers the choice.
(() => {
  const q = new URLSearchParams(location.search).get("lang");
  const saved = localStorage.getItem("yanos.site.lang");
  const auto = /^(ru|uk|be|kk)/i.test(navigator.language || "") ? "ru" : "en";
  const set = (l) => {
    document.documentElement.classList.toggle("ru", l === "ru");
    document.documentElement.lang = l;
    document.title = l === "ru" ? "YanOS — файлы, музыка и приложения в одном спокойном месте" : "YanOS — your files, music and apps in one calm place";
  };
  set(q === "ru" || q === "en" ? q : saved || auto);
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-set]");
    if (!b) return;
    localStorage.setItem("yanos.site.lang", b.dataset.set);
    set(b.dataset.set);
  });
})();
