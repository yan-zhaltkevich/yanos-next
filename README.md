<div align="center">

<img src="web/icons/icon.svg" width="96" height="96" alt="">

# YanOS

**Your files, music and apps. One system, every screen.**

A web operating system that opens in a browser and installs like a native app:<br>
a drive and a music player built on Telegram, an App Store where every app runs in its own sealed box,<br>
and one Google account for all of it.

[**Open YanOS**](https://yanos-app.web.app) · [Live demo](https://yanos-app.web.app/?demo) · [Website](https://yanos-os.web.app) · [Make an app](docs/APPS.md)

<br>

<img src="docs/screens/desktop-home-en.jpg" alt="YanOS on a computer: the home screen" width="880">

<br><br>

<img src="docs/screens/phone-home-en.jpg" alt="Home" width="200">&nbsp;
<img src="docs/screens/phone-apps-en.jpg" alt="App Store" width="200">&nbsp;
<img src="docs/screens/phone-app-en.jpg" alt="An app's page" width="200">&nbsp;
<img src="docs/screens/phone-music-en.jpg" alt="Music" width="200">

</div>

## Highlights

- **Drive in your Telegram.** Files live in the user's private chat with the YanOS bot; YanOS shows them as a real drive with folders, search, previews, rename and move. Anything sent to the bot from any Telegram app appears in Drive a moment later.
- **Music.** Songs from the same chat, a full player with shuffle and repeat, a mini player and lock-screen controls (Media Session).
- **App Store.** Editors' picks, categories, search, a personal *My collection* synced across devices, and a page for every app with screenshots or a live miniature, version, size and where it works best. Any app opens in a window or full screen.
- **Apps in sealed boxes.** An app is a small website in a ZIP. Anyone signed in can publish one from the Developer screen. Apps run on a separate origin in a sandboxed frame and never see files, tokens or accounts.
- **Google sign-in, Telegram when you want it.** Nothing opens without a Google account. Telegram is linked later in Settings; Drive and Music show a lock until it is.
- **Seven languages.** English, Русский, Українська, Polski, Deutsch, Español, 简体中文. Picked from the device, switchable any time, passed on to every app; the bot answers in the same language.
- **Liquid-glass design.** A glass tab bar you can scrub with one finger, a side rail on larger screens, light and dark themes, five accent colours.
- **Installable and self-updating.** A Progressive Web App for iOS, iPadOS, Android, macOS, Windows and Linux, with step-by-step install help for each device and *Settings → Updates* to check for and load a new version.
- **admin+.** The owner sees who signed up, can block accounts, and can feature, hide, limit or delete any app.

<img src="docs/screens/desktop-apps-en.jpg" alt="The App Store on a computer" width="100%">

## Architecture

Serverless end to end, with no build step and no framework: plain JavaScript modules and one stylesheet.

```
 Any device ── yanos-app.web.app (Firebase Hosting) ── the app shell: web/ (PWA, offline cache, 7 languages)
    │              └─ Google sign-in (Firebase Auth) ─► signed ID token
    │
    ├──► yanos-api.yanos.workers.dev (Cloudflare Worker: worker/src/api.js)
    │       verifies the ID token on every call · D1 SQL: people, file index, apps, collections, app data
    │       Telegram Bot API ◄──► the user's chat with @yan_os_bot (the files themselves)
    │       /dl/… signed, expiring download links, streamed from Telegram
    │
    └──► yanos-apps.yanos.workers.dev (Cloudflare Worker: worker/src/apps.js)
            published apps from KV at /a/<app>/<random version>/ · the SDK at /_yanos/sdk.js
            shown in a sandboxed iframe; talks to YanOS only through postMessage
```

| Folder | What is in it |
| --- | --- |
| `web/` | The app: `index.html`, `app.js` (all screens), `lang/` (seven languages), `app.css`, service worker, manifest, icons |
| `worker/` | Two Cloudflare Workers: `src/api.js` (API, bot webhook, downloads), `src/apps.js` (serves apps and the SDK), `schema.sql` (D1) |
| `site/` | The website at yanos-os.web.app, with a live demo |
| `tools/` | `seed-app.mjs`: pre-install an app from a folder |
| `docs/` | [`APPS.md`](docs/APPS.md): how to make an app; screenshots |

### Security model

The code is public, so nothing depends on it being secret:

- **Identity.** Every API call carries a Firebase ID token that the Worker verifies itself: RS256 signature against Google's keys, audience, issuer, expiry, and the `google.com` provider. Every query is scoped to that person; admin+ is decided on the server by a secret owner id.
- **Telegram linking** goes through a one-time code that only the account's owner can create, and the bot asks for a confirmation that names the YanOS account before anything is linked.
- **Secrets** live only in Worker secrets: the bot token, the webhook secret, the link-signing key and the owner id. The Firebase web config in `web/app.js` is public by design.
- **The bot webhook** only accepts requests with Telegram's secret header. Download links are HMAC-signed and expire.
- **Apps** are served from a different origin than YanOS, in a sandboxed iframe, with a random path per version. They get only a first name, the language and the theme. Data saved through `YanOS.storage` is kept per person and per app on the server. Uploads are size- and rate-limited.
- **The browser side** has a strict Content-Security-Policy on the app and the site, and every string from people or apps is escaped before it reaches the page.

Found a problem? See [SECURITY.md](SECURITY.md).

### Limits

Telegram sets two limits for bots: a website can **upload files up to 50 MB** and **open files up to 20 MB**. Bigger files (up to 2 GB) are sent to the bot in Telegram: they appear in Drive, and YanOS can send them back to the chat to open there. Apps: 40 MB per app, 25 MB per file, 600 files.

## Deploy your own

You need a Firebase project, a Cloudflare account and a Telegram bot from [@BotFather](https://t.me/BotFather).

1. **Firebase.** Create a project and a web app; in *Authentication → Sign-in method* enable **Google**. Put the web config into `CFG.firebase` in `web/app.js` and the project id into `.firebaserc` and `FIREBASE_PROJECT` in `worker/wrangler.toml`.
2. **Cloudflare.**
   ```bash
   cd worker && npm install && npx wrangler login
   npx wrangler d1 create yanos              # put the id into wrangler.toml
   npx wrangler kv namespace create yanos-apps   # put the id into wrangler.toml and apps.wrangler.toml
   npx wrangler d1 execute yanos --remote --file schema.sql
   npx wrangler secret put BOT_TOKEN        # from @BotFather
   npx wrangler secret put TG_SECRET        # any long random string
   npx wrangler secret put URL_SECRET       # another long random string
   npx wrangler secret put OWNER_TG         # your Telegram user id: you get admin+
   npm run deploy
   ```
   Set `APP_URL`, `APP_ORIGINS`, `BOT_USERNAME` and `APPS_ORIGIN` in `wrangler.toml` to your addresses.
3. **Telegram.** Point the bot at the Worker:
   ```bash
   curl "https://api.telegram.org/bot<BOT_TOKEN>/setWebhook" -d url=https://<your api worker>/tg/hook -d secret_token=<TG_SECRET> -d 'allowed_updates=["message","callback_query"]'
   ```
4. **The app.** Set `CFG.api`, `CFG.apps`, `CFG.bot` and `CFG.version` in `web/app.js`, update the addresses in the Content-Security-Policy in `firebase.json`, then:
   ```bash
   firebase deploy --only hosting:app
   ```
   The website in `site/` is optional; it deploys the same way as the `site` target of its own Firebase project.
5. **Releasing an update.** Raise the version in `web/version.json`, `CFG.version` in `web/app.js` and `CACHE` in `web/sw.js`, and deploy. Installed copies notice the new version by themselves; people can also load it from *Settings → Updates*.

To work on the app locally, serve `web/` (for example `python3 -m http.server 8751 --directory web`) and open `http://localhost:8751/?demo`. Demo mode shows made-up data without signing in. `?demo=notg` shows the "link Telegram" screens, `?demo=out` the sign-in screen; add `&dark`, `&lang=de` or `#apps` to jump straight to a theme, a language or a screen.

## Contributing

Ideas, bug reports and pull requests are welcome, see [CONTRIBUTING.md](CONTRIBUTING.md). Want to add something for everyone without touching the core? [Make an app](docs/APPS.md).

## License

[MIT](LICENSE). Apps published in YanOS belong to their authors and carry their own licences.
