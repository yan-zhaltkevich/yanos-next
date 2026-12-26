# Making a YanOS app

A YanOS app is a small website: an `index.html` and the files next to it, packed in a ZIP.
Anyone signed in to YanOS can upload one, and it is open to everyone right away.

## The short version

1. Make a website. Plain HTML, CSS and JavaScript work; so does anything that builds to static files (Vite, React, Svelte…).
2. Use **relative paths**: `assets/app.js`, not `/assets/app.js`. The app is served from `/a/<id>/<version>/`, so a path
   that starts with `/` points outside it. The only absolute path that works is the SDK, `/_yanos/sdk.js`.
3. Add a `yanos.json` (below) and, if you like, an `icon.png` or `icon.svg`.
4. Zip the folder — `index.html` at the top of the ZIP or inside one folder — and upload it in YanOS → **Apps → Developer**.
5. To update, upload a new ZIP with the same `id` from the same account. Every upload gets a new address; the old files are removed.

## yanos.json

```json
{
  "id": "star-quest",
  "name": { "en": "Star Quest", "ru": "Звёздный квест" },
  "description": { "en": "A tiny space adventure", "ru": "Маленькое космическое приключение" },
  "icon": "🌌",
  "color": "night",
  "category": "games",
  "needs": "phone",
  "credits": { "by": "Your name", "license": "MIT", "source": "https://github.com/you/star-quest" }
}
```

| Field | What it is |
| --- | --- |
| `id` | The app's address: Latin letters, digits and hyphens, 3–32 characters. First come, first served. |
| `name` | Up to 60 characters. An object by language (`en`, `ru`) or one string for all. |
| `description` | Up to 300 characters, same shape as `name`. |
| `icon` | An emoji, or leave it out and put `icon.png` / `icon.svg` / `icon.webp` next to `index.html`. |
| `color` | The icon's background: `blue`, `violet`, `pink`, `orange`, `green`, `teal`, `red`, `indigo`, `slate`, `gold`, `lime`, `night`. |
| `category` | `apps`, `create`, `work`, `dev`, `games` or `life`. |
| `needs` | Optional: `"desktop"` or `"phone"` if the app only really works on one of them. |
| `credits` | Optional: who made it, the licence, and an `https://` link to the source. Shown under *About this app*. |

Everything here can also be filled in or changed in the upload form.

**Limits:** 40 MB per app, 25 MB per file, 600 files.

## The SDK

```html
<script src="/_yanos/sdk.js"></script>
<script type="module">
  const { user, lang, theme, inYanOS } = await YanOS.ready();
  document.documentElement.lang = lang;            // "en" or "ru"
  document.body.classList.toggle("dark", theme === "dark");
  YanOS.on("theme", (t) => document.body.classList.toggle("dark", t === "dark"));

  const save = (await YanOS.storage.get("save")) ?? { level: 1 };
  await YanOS.storage.set("save", { ...save, level: save.level + 1 });

  const { best } = await YanOS.scores.submit("main", 4200);          // higher is better
  const { top } = await YanOS.scores.top("main");                   // [{ name, score }, …]
  await YanOS.scores.submit("speedrun", 61.4, { lower: true });      // lower is better

  YanOS.haptic("light");   // "light" | "medium" | "heavy" — a short vibration where the device has one
  YanOS.close();           // closes the app's box
</script>
```

| Call | What it does |
| --- | --- |
| `YanOS.ready()` | `{ user: { name, lang }, lang, theme, inYanOS }`. `user.name` is the first name, or `"Guest"`. |
| `YanOS.lang`, `YanOS.theme` | The same, available at once (from the address, before `ready()`). |
| `YanOS.storage.get(key)` / `set(key, value)` | Data kept for this person and this app. Any JSON value up to 256 KB, up to 500 keys; `set(key, null)` deletes. Signed in: kept on the YanOS server and follows the person between devices. Not signed in: kept in the browser. |
| `YanOS.scores.submit(board, score, { lower })` | Records the person's best on a leaderboard; returns `{ best }`. |
| `YanOS.scores.top(board, { lower })` | The leaderboard: `{ top: [{ name, score }] }`. Empty when not signed in. |
| `YanOS.on("theme", fn)` | Called when the person switches between light and dark. |
| `YanOS.haptic(kind)`, `YanOS.close()` | A vibration; close the app. |

Opened on its own (outside YanOS), the SDK still works: data goes to `localStorage`, and `inYanOS` is `false`.
The language and theme also arrive in the address as `?lang=` and `?theme=`.

## The box your app runs in

- Apps are served from `https://yanos-apps.yanos.workers.dev`, a different origin from YanOS, inside a sandboxed iframe.
  An app can't reach YanOS, the person's files, their account or the YanOS API — only the SDK calls above.
- Allowed: scripts, forms, pop-ups, dialogs (`alert`/`confirm`), downloads, pointer lock, full screen, the clipboard (write),
  autoplay, and the camera and microphone (the browser asks the person first).
- All apps share that one origin, so `localStorage`, IndexedDB and cookies are visible to other apps. Keep anything
  personal in `YanOS.storage`, which is separate for every app and every person.
- Network requests to other sites work as they would from any website (CORS applies).
- Every upload lives at a random address, and files are cached for a long time — that is why an update always needs a new upload.

## Rules

Apps are open to everyone the moment they are uploaded, so the owner can hide or delete any app. Please don't upload
anything that collects passwords or payment details, pretends to be someone else, or that you have no right to share.
