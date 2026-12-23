# JUSTS.H.E. Fashion Catalogue Generator

Local single-user photo studio for Indian fashion listings. Plan 10, 30, 50 or 70 shots with varied light settings and props, upload up to four reference photos, and download the completed images as a ZIP.

## Quick start

Install [Node.js](https://nodejs.org/) 24 LTS. Open a terminal in the folder containing package.json. No third-party packages are needed.

    npm start

Open http://127.0.0.1:8787 in your browser. Choose JPEG, PNG or WebP product photos (15 MB total). Keep test mode checked and select Run free test. The ZIP contains copies of the first upload to demonstrate naming and downloads. No AI requests occur in this mode.

## Generate real photos

1. Get an [OpenAI API key](https://platform.openai.com/api-keys) with image model access and review [API pricing](https://openai.com/api/pricing/).
2. Stop the server with Ctrl+C. Copy .env.example to .env with PowerShell command `Copy-Item .env.example .env` or macOS/Linux command `cp .env.example .env`. Set OPENAI_API_KEY in .env. Keep this file private. Never upload it to GitHub.
3. Run `npm start` again. Enter the SKU and exact comma-separated size labels manually. Sizes rotate in order. For kids, choose one age per batch and enter matching sizes. Mixed angles repeats front, back, side, fabric detail and front lifestyle. Include back and close-up references for best results.
4. Uncheck test mode. Start with 10 at low quality to review the garment. Confirm the paid batch. Each shot sends all references and instructions to the [OpenAI image edits API](https://developers.openai.com/api/docs/guides/image-generation/) and requests one 1024 × 1024 JPEG. Use only authorized images. The model can be changed in .env.
5. Pause takes effect after the current request. Download any completed shots while waiting. On failure check credentials, billing, model access or limits before resuming. Retrying a timed-out shot can incur another charge.

Keep the server running. Refreshing the browser restores the active batch. Download your ZIP before starting another batch or stopping the server. Results are held in a temporary directory removed on normal shutdown. A crash can leave temporary files. Review each result for garment accuracy and model variation before listing. AI cannot guarantee exact reproduction or unique identities.

## Hosting

GitHub stores the source. Run this application locally. GitHub Pages cannot run the Node backend. Keep the server bound to loopback. It has no public user authentication or spending controls.

## Tests

Run `npm test` for shot planning, size rotation, child casting and batch limit checks.
