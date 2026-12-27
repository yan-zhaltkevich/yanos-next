# Making a YanOS app

A YanOS app is a small website: an `index.html` and the files next to it, packed in a ZIP.
Anyone signed in to YanOS can upload one, and it is in the App Store for everyone right away.

## The short version

1. Make a website. Plain HTML, CSS and JavaScript work; so does anything that builds to static files (Vite, React, Svelte…).
2. Use **relative paths**: `assets/app.js`, not `/assets/app.js`. The app is served from `/a/<id>/<version>/`, so a path
   that starts with `/` points outside it. The only absolute path that works is the SDK, `/_yanos/sdk.js`.
3. Add a `yanos.json` (below), an icon and, ideally, a few screenshots.
4. Zip the folder (with `index.html` at the top of the ZIP or inside one folder) and upload it in YanOS → **App Store → Developer**.
5. To update, upload a new ZIP with the same `id` from the same account. Every upload gets a new address; the old files are removed.

## yanos.json

```json
{
  "id": "star-quest",
  "version": "1.2",
  "name": { "en": "Star Quest", "de": "Sternenreise", "zh": "星际探索" },
  "description": { "en": "A calm space puzzle: connect the stars into constellations." },
  "icon": "🌌",
  "color": "night",
  "category": "games",
  "needs": "phone",
  "screenshots": ["shots/1.png", "shots/2.png", "shots/3.png"],
  "credits": { "by": "Your name", "license": "MIT", "source": "https://github.com/you/star-quest" }
}
```

| Field | What it is |
| --- | --- |
| `id` | The app's address: Latin letters, digits and hyphens, 3 to 32 characters. First come, first served. |
| `version` | Optional: your own version label, up to 20 characters. Shown on the app's page in the Store. |
| `name` | Up to 60 characters. An object by language (`en`, `ru`, `uk`, `pl`, `de`, `es`, `zh`) or one string for all. Missing languages fall back to English. |
| `description` | Up to 300 characters, same shape as `name`. |
| `icon` | An emoji, or leave it out and put `icon.png` / `icon.svg` / `icon.webp` next to `index.html`. |
| `color` | The icon's background: `blue`, `violet`, `pink`, `orange`, `green`, `teal`, `red`, `indigo`, `slate`, `gold`, `lime`, `night`. |
| `category` | `apps`, `create`, `work`, `dev`, `games` or `life`. |
| `needs` | Optional: `"desktop"` or `"phone"` if the app only really works on one of them. The Store shows it as *Works on*. |
| `screenshots` | Optional: up to 6 image paths inside the ZIP (PNG, JPEG, WebP, GIF or AVIF). Without them, the Store shows a live miniature of the app instead. |
| `credits` | Optional: who made it, the licence, and an `https://` link to the source. Shown under *Information*. |

The name, description, icon, colour and category can also be filled in or changed in the upload form.

**Limits:** 40 MB per app, 25 MB per file, 600 files. Up to 8 uploads a day per account.

## How your app appears in the Store

- **The app's page** shows the icon, name and author, *Open*, *Add to collection* and *Open full screen*, then the category,
  your version, the size and where it works, the screenshots (or a live miniature), the description and the credits.
- **My collection.** People add apps to their collection; it sits at the top of Home and of the Store, on all their devices.
- **Featured.** The owner can feature an app; featured apps get a large banner at the top of the Store.
- **The live miniature** loads your app with `?preview=1` in the address and answers SDK calls as for a guest, so nothing
  is saved. If your app does something on start (sound, a timer), you can skip it when `preview=1` is set.
- **Full screen.** Any app can be opened full screen; the person leaves it with the small button in the corner or Esc.

## The SDK

```html
<script src="/_yanos/sdk.js"></script>
<script type="module">
  const { user, lang, theme, inYanOS } = await YanOS.ready();
  document.documentElement.lang = lang;            // "en", "ru", "uk", "pl", "de", "es" or "zh"
  document.body.classList.toggle("dark", theme === "dark");
  YanOS.on("theme", (t) => document.body.classList.toggle("dark", t === "dark"));

  const save = (await YanOS.storage.get("save")) ?? { level: 1 };
  await YanOS.storage.set("save", { ...save, level: save.level + 1 });

  YanOS.haptic("light");   // "light" | "medium" | "heavy": a short vibration where the device has one
  YanOS.close();           // closes the app's box
</script>
```

| Call | What it does |
| --- | --- |
| `YanOS.ready()` | `{ user: { name, lang }, lang, theme, inYanOS }`. `user.name` is the first name, or `"Guest"`. |
| `YanOS.lang`, `YanOS.theme` | The same, available at once (from the address, before `ready()`). |
| `YanOS.storage.get(key)` / `set(key, value)` | Data kept for this person and this app. Any JSON value up to 256 KB, up to 500 keys; `set(key, null)` deletes. Kept on the YanOS server, so it follows the person between devices. |
| `YanOS.on("theme", fn)` | Called when the person switches between light and dark. |
| `YanOS.haptic(kind)`, `YanOS.close()` | A vibration; close the app. |

Opened on its own (outside YanOS), the SDK still works: data goes to `localStorage`, and `inYanOS` is `false`.
The language and theme also arrive in the address as `?lang=` and `?theme=`.

## The box your app runs in

- Apps are served from `https://yanos-apps.yanos.workers.dev`, a different origin from YanOS, inside a sandboxed iframe.
  An app can't reach YanOS, the person's files, their account or the YanOS API. Only the SDK calls above.
- Allowed: scripts, forms, pop-ups, dialogs (`alert`/`confirm`), downloads, pointer lock, full screen, the clipboard (write),
  autoplay, and the camera and microphone (the browser asks the person first).
- All apps share that one origin, so `localStorage`, IndexedDB and cookies are visible to other apps. Keep anything
  personal in `YanOS.storage`, which is separate for every app and every person.
- Network requests to other sites work as they would from any website (CORS applies).
- Every upload lives at a random address, and files are cached for a long time, which is why an update always needs a new upload.

## Rules

Apps are open to everyone the moment they are uploaded, so the owner can hide, limit or delete any app. Please don't upload
anything that collects passwords or payment details, pretends to be someone else, or that you have no right to share.
