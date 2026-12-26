// YanOS apps — a Cloudflare Worker that serves the apps people upload.
//
// /a/<slug>/<version>/<path>  a file of an app, from KV (app/<slug>/<version>/<path>)
// /_yanos/sdk.js              the YanOS SDK for apps
//
// This is a different address from YanOS itself, so an app can not reach YanOS, its sign-in or the API as the person.
// The version is random, so the address of a private app can not be guessed.

import { typeOf } from "./types.js";

const SDK = `// YanOS SDK. Add to index.html:  <script src="/_yanos/sdk.js"></script>
//   const { user, theme, lang } = await YanOS.ready();
//   await YanOS.storage.set("progress", { level: 3 });  const p = await YanOS.storage.get("progress");
//   await YanOS.scores.submit("main", 1200);            const { top } = await YanOS.scores.top("main");
//   YanOS.haptic("light");  YanOS.close();  YanOS.on("theme", (t) => …);
// In YanOS the data is kept per person on the YanOS server; opened on its own it uses localStorage.
(function () {
  const inYanOS = window.parent !== window;
  const q = new URLSearchParams(location.search);
  let seq = 0;
  const waiting = {}, handlers = {};
  window.addEventListener("message", (e) => {
    if (e.source !== window.parent) return;
    const d = e.data;
    if (!d) return;
    if (d.yanos === "event" && handlers[d.name]) { for (const f of handlers[d.name]) try { f(d.value); } catch (err) { console.error(err); } return; }
    if (d.yanos !== "sdk-reply" || !waiting[d.id]) return;
    const w = waiting[d.id];
    delete waiting[d.id];
    d.ok ? w.resolve(d.result) : w.reject(new Error(d.error || "error"));
  });
  function call(method, args) {
    return new Promise((resolve, reject) => {
      const id = ++seq;
      waiting[id] = { resolve, reject };
      window.parent.postMessage({ yanos: "sdk", id, method, args: args || {} }, "*");
      setTimeout(() => { if (waiting[id]) { delete waiting[id]; reject(new Error("timeout")); } }, 15000);
    });
  }
  const local = {
    get(k) { try { return JSON.parse(localStorage.getItem("yanos:" + k)); } catch (e) { return null; } },
    set(k, v) { try { v == null ? localStorage.removeItem("yanos:" + k) : localStorage.setItem("yanos:" + k, JSON.stringify(v)); } catch (e) { /* private mode */ } return { ok: true }; },
  };
  const lang0 = (q.get("lang") || navigator.language || "en").slice(0, 2);
  const theme0 = q.get("theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  const guest = () => ({ user: { name: "Guest", lang: lang0 }, lang: lang0, theme: theme0, inYanOS: false });
  window.YanOS = {
    inYanOS,
    lang: lang0,
    theme: theme0,
    ready: () => inYanOS ? call("hello").then((r) => ({ ...r, lang: (r.user && r.user.lang) || lang0, inYanOS: true })).catch(guest) : Promise.resolve(guest()),
    storage: {
      get: (key) => inYanOS ? call("storage.get", { key }) : Promise.resolve(local.get(key)),
      set: (key, value) => inYanOS ? call("storage.set", { key, value }) : Promise.resolve(local.set(key, value)),
    },
    scores: {
      submit: (board, score, opts = {}) => inYanOS ? call("scores.submit", { board, score, lower: !!opts.lower })
        : Promise.resolve({ best: Math[opts.lower ? "min" : "max"](score, local.get("best:" + board) ?? score) }).then((r) => { local.set("best:" + board, r.best); return r; }),
      top: (board, opts = {}) => inYanOS ? call("scores.top", { board, lower: !!opts.lower }) : Promise.resolve({ top: [] }),
    },
    on: (name, f) => { (handlers[name] = handlers[name] || []).push(f); },
    haptic: (kind = "light") => { if (inYanOS) window.parent.postMessage({ yanos: "sdk", id: 0, method: "haptic", args: { kind } }, "*"); },
    close: () => { if (inYanOS) window.parent.postMessage({ yanos: "sdk", id: 0, method: "close" }, "*"); },
  };
})();
`;

const SAFE = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
  "cross-origin-resource-policy": "cross-origin",
  "permissions-policy": "camera=(self), microphone=(self), geolocation=(), payment=(), usb=(), serial=(), bluetooth=()",
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method !== "GET" && request.method !== "HEAD") return new Response("method not allowed", { status: 405 });

    if (url.pathname === "/_yanos/sdk.js") {
      return new Response(SDK, { headers: { ...SAFE, "content-type": "text/javascript; charset=utf-8", "cache-control": "public, max-age=3600" } });
    }
    const m = url.pathname.match(/^\/a\/([a-z0-9-]{3,32})\/([a-z0-9]{16})(\/.*)?$/);
    if (!m) return new Response("YanOS apps", { status: url.pathname === "/" ? 200 : 404, headers: { ...SAFE, "content-type": "text/plain" } });
    if (!m[3]) return Response.redirect(`${url.origin}/a/${m[1]}/${m[2]}/${url.search}`, 301);

    const cache = caches.default;
    const key = new Request(`${url.origin}${url.pathname}`);
    const hit = await cache.match(key);
    if (hit) return hit;

    let path = decodeURIComponent(m[3].slice(1));
    if (path === "" || path.endsWith("/")) path += "index.html";
    if (path.split("/").some((s) => s === "..")) return new Response("not found", { status: 404 });
    const base = `app/${m[1]}/${m[2]}/`;
    let obj = await env.FILES.getWithMetadata(base + path, { type: "stream" });
    if (!obj.value && !/\.[a-z0-9]{1,8}$/i.test(path)) {
      path += "/index.html";
      obj = await env.FILES.getWithMetadata(base + path, { type: "stream" });
    }
    if (!obj.value) return new Response("not found", { status: 404, headers: { ...SAFE, "content-type": "text/plain" } });
    const res = new Response(obj.value, {
      headers: { ...SAFE, "content-type": (obj.metadata && obj.metadata.type) || typeOf(path), "cache-control": "public, max-age=31536000, immutable" },
    });
    ctx.waitUntil(cache.put(key, res.clone()));
    return res;
  },
};
