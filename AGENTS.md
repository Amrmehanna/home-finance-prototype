# Rules for working in this repo

This repo is the only source of truth. Nothing may live only on one machine: every approved change is committed and published from here.

## What is here

| Path | Contents | Live link |
|---|---|---|
| `mobile/` | Treasury Bills mobile prototype, English and Arabic (`?lang=ar`) | `https://amrmehanna.github.io/treasury-bills/mobile/` |
| `admin/` | Treasury Bills admin portal: maker, checker, history | `https://amrmehanna.github.io/treasury-bills/admin/` |
| `tools/` | Visual check, publish script, `reference/` images of every screen | |
| `index.html` | Forwards the root link to the mobile prototype | |
| `404.html` | Forwards links with the old folder names to `mobile/` and `admin/` | |

## Design rules

1. The screens are the approved design. Change only what the user asked for, in place. Do not redraw, rewrite, restyle or convert them to another framework.
2. Use the icon, illustration and font files in the `assets/` and `fonts/` folders. Do not make your own versions. If text shows in Segoe UI, Arial or Roboto, a font path is broken.
3. Apply every mobile change in both English and Arabic (RTL).
4. Keep the `data-act` attributes and `id`s. The screens and the check use them.
5. "EGP" stays in Latin letters, before the amount, with Latin digits, in both languages.

## Steps for every update

1. `git checkout main && git pull` before you edit. Other tools also push to this repo.
2. Make the change.
3. In `tools/`: `npm install` and `npx playwright install chromium` (first time only), then `npm run check`. It compares your copy with the published version and marks each screen `same` or `CHANGED`. Only screens the request affects may be `CHANGED`.
4. If a screen you did not mean to change is marked `CHANGED`, fix it first. Do not publish it.
5. Publish right away, without waiting for approval: `npm run reference`, commit everything on `main` with a clear message, then `npm run publish-live`. It pushes `main` and updates `gh-pages`, which serves the live links. Never force push. If a push is refused, pull, keep the other changes, run the check again and publish.
   Ask the user first only when the request is unclear or deletes a screen.
6. Open the live link, confirm the change is there and send the user the link with what changed. GitHub usually takes one or two minutes, sometimes longer.
