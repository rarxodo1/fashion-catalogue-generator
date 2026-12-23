# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Overview

A local, single-user web app that turns up to four garment photos into 1, 10, 30, 50 or 70 square catalogue shots through Replicate FLUX.2 Pro or OpenAI image edits. See README.md for user instructions.

Plain Node.js (>= 22.15) ES modules and browser JavaScript. There are no dependencies, no build step and no linter. Keep it that way unless asked.

## Commands

- `npm start`: serve http://127.0.0.1:8787, loading `.env` if present
- `npm test`: run all tests, offline
- `node --test plan.test.js`: run one test file
- `node --test --test-name-pattern="Mixed kidswear"`: run one test by name

`START-HERE.bat` runs `launch.mjs`, the Windows launcher that starts the server and opens the browser.

## Architecture

- `plan.js`: pure functions. `plan()` validates settings and returns the shot list; `prompt()` builds the text for one shot. **Shared by server and browser**, so use no Node or DOM APIs here.
- `server.js`: HTTP routes, the batch loop, OpenAI calls and a hand-written streaming ZIP. Importing it starts the server, so tests cannot import it without side effects.
- `replicate.js`: Replicate client. `fetch` and sleep are injected so tests can simulate them.
- `ui.js`, `index.html`, `style.css`: the page. It polls `/status` every 2 seconds.

Routes: GET `/status`, `/zip`, `/<generated file>` and the static files; POST `/start`, `/pause`, `/resume`.

There is one in-memory `job` at a time, with images in a temporary folder deleted on shutdown. `job.files.length` is the index of the next shot, which is how Resume knows where to continue. An error in a shot pauses the batch.

## Things to preserve

- **Avoid duplicate charges.** `job.predictionId` is kept when polling or downloading fails, so Resume rechecks the paid prediction. It is cleared only after the image is saved or the prediction fails.
- **Keep credentials on the server.** The Replicate token goes only to `api.replicate.com`, never to the output download. Output URLs must be HTTPS on `replicate.delivery`.
- **Keep the server local.** It binds to loopback and checks Host and Origin. Do not loosen this without adding authentication and spending limits.
- **Every scene and prop in a batch is unique**, and tests enforce it. The `props` list has 71 entries, enough for the largest batch of 70.
- The Content Security Policy blocks inline scripts and styles. Use `ui.js` and `style.css`.

## Changes that span files

- New static file: add it to `staticFiles` in `server.js`, or it will not be served.
- New batch size: update `plan.js`, the radio buttons in `index.html`, and the README. Above 70, also extend `props`, `tones` and the posture list in `plan.js`.
- New provider: update `generate()`, the `/start` validation and `/status` in `server.js`, plus the provider select in `index.html` and its handling in `ui.js`.

## Testing

Tests use `node:test` and `node:assert/strict`, and must never contact a real provider. To check the app by hand, leave **Test with copies of the first photo** ticked: it makes no API calls. Do not run paid generation unless the user explicitly asks.

## Style

Two-space indentation, no semicolons at line ends, single quotes, compact code and few comments. Never commit `.env` or put real tokens in `.env.example`.
