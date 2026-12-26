# Contributing to YanOS

Thanks for wanting to help. Ideas, bug reports and pull requests are all welcome.

## Ideas and bugs

Open an [issue](https://github.com/yan-zhaltkevich/yanos-next/issues/new/choose). For a bug, say what you did, what you expected,
what happened instead, and on which device and browser. Screenshots help — just keep personal data out of them.

## Pull requests

1. Fork, make a branch, keep the change focused on one thing.
2. Run the app locally: `python3 -m http.server 8751 --directory web`, then open `http://localhost:8751/?demo`.
   Demo mode shows made-up data and needs no account; `?demo=notg` and `?demo=out` show the other states.
3. Check it on a phone-sized window and a computer-sized one, in the light and the dark theme, and in at least two languages (`&lang=de`, `&lang=zh`…).
4. New texts go into `web/lang/en.js` and every other file in `web/lang/` — seven languages, the same keys in each. A text missing from a language falls back to English.
5. Check the JavaScript: `node --check web/app.js && node --check worker/src/api.js && node --check worker/src/apps.js`.
6. Describe what changed and why, with a screenshot for anything visible.

### The rules of the house

- **No build step.** Plain JavaScript modules and one stylesheet. No framework, no bundler, as few dependencies as possible.
- **Escape everything** that comes from people or apps before it goes into HTML (`esc()` in `app.js`).
- **Checks belong on the server.** The browser is never trusted with a decision about access.
- **No secrets and no personal data** in commits, issues or screenshots.
- **Plain words** in the interface: say what happens, not how it works inside.

## Making an app instead

Many ideas don't need a change to YanOS at all: they can be an app that anyone can open. See [docs/APPS.md](docs/APPS.md).

By contributing you agree that your contribution is licensed under the [MIT licence](LICENSE).
