<div align="center">

<img src="web/icons/icon.svg" width="88" height="88" alt="">

# YanOS

**Your files, music and apps — in one calm place.**

A light web OS: a drive and a music player that keep your files in your own Telegram,<br>
and apps anyone can upload, each running in its own sealed box.

[**Open YanOS**](https://yanos-app.web.app) · [Website](https://yanos-os.web.app) · [Make an app](docs/APPS.md) · [Suggest an improvement](https://github.com/yan-zhaltkevich/yanos-next/issues/new/choose)

<br>

<img src="docs/screens/desktop-home-en.png" alt="YanOS on a computer: the home screen" width="860">

<br><br>

<img src="docs/screens/phone-home-en.png" alt="Home" width="190">&nbsp;
<img src="docs/screens/phone-drive-en.png" alt="Drive" width="190">&nbsp;
<img src="docs/screens/phone-music-en.png" alt="Music" width="190">&nbsp;
<img src="docs/screens/phone-apps-dark-en.png" alt="Apps in the dark theme" width="190">

</div>

## What it does

- **Drive in your Telegram.** Files live in your private chat with the YanOS bot; YanOS shows them as a real drive — folders, search, previews, rename, move. Send anything to the bot from any Telegram app and it shows up in Drive.
- **Music.** Songs from the same chat, a full player with shuffle and repeat, a mini player and lock-screen controls (Media Session).
- **Apps in boxes.** An app is a small website in a ZIP. Anyone signed in can upload one from the Developer screen and it is open to everyone at once — no review queue. Apps run on a separate address in a sandboxed frame, so they never see your files or your account.
- **Sign in with Google.** That is the whole account. Telegram is optional and only needed for Drive and Music.
- **admin+.** The owner sees the people who signed up, can block someone, and can hide, delete or limit any app to chosen people.
- **Installable.** A PWA: home screen, Dock, offline shell. Light by default, dark or system, five accent colours, English and Russian.

<img src="docs/screens/desktop-music-dark-en.png" alt="YanOS in the dark theme: the music player" width="100%">

## How it is built

No build step and no framework: plain JavaScript modules, one stylesheet. Everything runs on free tiers.

```
 Browser ── yanos-app.web.app (Firebase Hosting) ── the app: web/
    │            └─ Google sign-in (Firebase Auth) ─► ID token
    │
    ├──► yanos-api.yanos.workers.dev (Cloudflare Worker: worker/src/api.js)
    │       checks the ID token · D1 (people, file index, apps, app data, scores)
    │       Telegram Bot API ◄──► your chat with @yan_os_bot (the files themselves)
    │       /dl/… signed, expiring download links, streamed from Telegram
    │
    └──► yanos-apps.yanos.workers.dev (Cloudflare Worker: worker/src/apps.js)
            uploaded apps from KV at /a/<app>/<random version>/ · the SDK at /_yanos/sdk.js
            shown in a sandboxed iframe; talks to YanOS only through postMessage
```

| Folder | What is in it |
| --- | --- |
| `web/` | The app: `index.html`, `app.js` (all screens), `i18n.js` (texts), `app.css`, service worker, icons |
| `worker/` | Two Cloudflare Workers: `src/api.js` (API, bot webhook, downloads), `src/apps.js` (serves apps and the SDK), `schema.sql` (D1) |
| `site/` | The website at yanos-os.web.app |
| `tools/` | `seed-app.mjs` (pre-install an app from a folder), `legacy-to-d1.py` (move a YanOS 1 Drive index over) |
| `docs/` | [`APPS.md`](docs/APPS.md) — how to make an app; screenshots |

### Security model

The code is public, so nothing depends on it being secret:

- Every API call carries a Firebase ID token that the Worker verifies itself (RS256 against Google's keys, audience, issuer, expiry). Every query is scoped to that person; admin+ is decided on the server by a secret owner id.
- Secrets live only in Worker secrets: the bot token, the webhook secret, the link-signing key and the owner id. Nothing secret is in this repository; the Firebase web config in `web/app.js` is public by design.
- The bot webhook only accepts requests with Telegram's secret header. Download links are HMAC-signed and expire.
- Uploaded apps are served from a different origin than YanOS, in a sandboxed iframe, with a random path per version. They get only a first name, the language and the theme. Data saved through `YanOS.storage` is kept per person and per app on the server. Apps share one origin with each other, so an app's own `localStorage` is not private from other apps — use the SDK for anything personal.
- Strict Content-Security-Policy on the app and the site; every string from people or apps is escaped before it reaches the page.

Found a problem? See [SECURITY.md](SECURITY.md).

### Limits

Telegram sets two limits for bots: a website can **upload files up to 50 MB** and **open files up to 20 MB**. Bigger files (up to 2 GB) you send to the bot in Telegram: they appear in Drive, and YanOS can send them back to your chat to open there. Apps: 40 MB per app, 25 MB per file, 600 files.

## Run your own

You need a Google account (Firebase, free Spark plan), a Cloudflare account (free) and a Telegram bot from [@BotFather](https://t.me/BotFather).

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
   curl "https://api.telegram.org/bot<BOT_TOKEN>/setWebhook" -d url=https://<your api worker>/tg/hook -d secret_token=<TG_SECRET> -d 'allowed_updates=["message"]'
   ```
4. **The app.** Set `CFG.api`, `CFG.apps` and `CFG.bot` in `web/app.js`, update the addresses in the Content-Security-Policy in `firebase.json`, then:
   ```bash
   firebase deploy --only hosting:app
   ```
   The website in `site/` is optional; it deploys the same way as the `site` target of its own Firebase project.

To work on the app locally, serve `web/` (for example `python3 -m http.server 8751 --directory web`) and open `http://localhost:8751/?demo` — demo mode shows made-up data without signing in. `?demo=notg` shows the "link Telegram" screens, `?demo=out` the signed-out ones.

## Contributing

Ideas, bug reports and pull requests are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md). Want to add something for everyone without touching the core? [Make an app](docs/APPS.md).

## History

YanOS 1 ran on a Raspberry Pi in 2026. It is retired; its code is archived at [yanos-legacy](https://github.com/yan-zhaltkevich/yanos-legacy). People who used it get their Drive and Music back by linking the same Telegram account in YanOS 2.

## License

[MIT](LICENSE). Apps uploaded to YanOS belong to their authors and carry their own licences.
