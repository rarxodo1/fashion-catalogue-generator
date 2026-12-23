# JUSTS.H.E. Fashion Catalogue Generator

Create a single sample or a batch of 10, 30, 50 or 70 square catalogue photos. Choose Replicate FLUX.2 Pro or OpenAI. Free test mode copies your first upload and never contacts an AI provider.

## Start locally

1. Install [Node.js 24 LTS](https://nodejs.org/). Download and extract the [project ZIP](https://github.com/rarxodo1/fashion-catalogue-generator/archive/refs/heads/main.zip).
2. On Windows, double-click **START-HERE.bat**. On other systems, run `npm start` in the extracted folder and open http://127.0.0.1:8787. No package installation is required.
3. Choose up to four photos of the same product, in JPEG, PNG or WebP format, 15 MB total. Enter your SKU and optional comma-separated size labels. Each batch rotates through labels. A single sample uses the first label.
4. Choose front views or mixed views (front, back, side, fabric detail and front lifestyle). Include reference photos for all requested angles. Choose one age per kidswear batch. Review the planned shots and run a free test to check ZIP export.

## Enable paid generation

Stop the server with Ctrl+C. Open PowerShell in the project folder and create a local configuration file if needed.

    if (!(Test-Path .env)) { Copy-Item .env.example .env }
    notepad .env

On macOS or Linux use `cp -n .env.example .env` and edit .env locally. Keep credentials out of source control, screenshots and chat. Never put a real token in .env.example.

- **Replicate** — Get a [Replicate API token](https://replicate.com/account/api-tokens). Paste it after `REPLICATE_API_TOKEN=` in .env. Check billing and [FLUX.2 Pro pricing](https://replicate.com/black-forest-labs/flux-2-pro). The app uploads the references through the Files API and reuses the uploaded URLs within a batch. Each shot submits a prompt with those URLs for a square 1 MP JPEG. The app polls the prediction and downloads its result.
- **OpenAI** — Put your [OpenAI API key](https://platform.openai.com/api-keys) after `OPENAI_API_KEY=` in .env. Review [pricing](https://openai.com/api/pricing/). Each shot sends the photos and prompt to the image edits endpoint for a 1024 × 1024 JPEG. The quality selector applies only to OpenAI.

Save .env and restart the app. Select the configured provider, choose **1** image, clear **Test with copies of the first photo**, and confirm the paid request. Only upload photos you have permission to send. Inspect garment accuracy before running a larger batch. Each generated shot can incur a separate charge. A configured key indicator does not verify provider access or billing.

## Pause, resume and download

Pause takes effect after the current shot. Download completed images before replacing a batch or stopping the server. Browser refresh restores the active batch while the process runs. The local server stores results in a temporary folder removed on normal shutdown. A crash can leave temporary files.

If polling or downloading fails, Resume rechecks the saved Replicate prediction ID. Output links can expire. If the initial submission timed out before an ID was received, check [Replicate predictions](https://replicate.com/predictions) before retrying to avoid duplicate charges. A failed or canceled prediction requires a new request. Restarting the server loses the batch and prediction IDs.

## Development

Run `npm test` for offline tests. These use simulated responses and do not check live model quality. The server binds to loopback for single-user use. Keep it local. Public deployment requires authentication, storage isolation and spending limits. Replicate provides model inference. The Node.js application runs separately.
