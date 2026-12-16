# Kunal Raj | Portfolio Studio

[Live portfolio](https://kunal-raj-signal-lab.dotingcornbread3.chatgpt.site/) · [Projects](https://kunal-raj-signal-lab.dotingcornbread3.chatgpt.site/#work)

An interactive portfolio for Kunal Raj, with project demos, scroll animations, skill exploration and a FastAPI editor. This repository contains the standalone FastAPI edition. The live site runs on separate managed hosting.

## Automatic deployment

Every push to [main](https://github.com/rajkunal6200/Portfolio/tree/main) triggers [Portfolio deployment](https://github.com/rajkunal6200/Portfolio/actions/workflows/portfolio.yml). To publish, commit your edits under `web/` and push them to main. The job checks Python and JavaScript syntax and parses the portfolio JSON. It signs in using a short-lived GitHub Actions OIDC identity, uploads the web files, and checks the [active commit](https://kunal-raj-signal-lab.dotingcornbread3.chatgpt.site/api/deployment) and homepage against the repository.

The production host runs a separate Worker API. Python and SQLite changes affect the standalone FastAPI edition only. Saved editor content takes precedence over web/portfolio.json. Releases do not replace owner permissions, uploads, counters or inbox records.

Keep credentials out of web/. The job publishes up to 40 public files (about 8 MB total) in the supported HTML, CSS, JavaScript, JSON, image, PDF and WOFF2 formats. Use the Actions tab to inspect a failure or run the workflow manually on main. To roll back, revert the relevant change and push the revert to main.

## Run on macOS

Open the repository folder in VS Code. Use Python 3.11 or newer and run in Terminal

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python start.py
```

Open http://127.0.0.1:8000/#edit and paste the temporary key printed in your own terminal. It changes on restart. Your edits remain in the data directory. Stop with Ctrl+C. For a private server deployment configure a strong PORTFOLIO_ADMIN_KEY in server secrets and run python -m uvicorn main:app behind HTTPS. Without that key the raw ASGI app is read-only. Do not commit keys or data to GitHub.

## Editing

On the hosted site only the signed-in owner sees Edit portfolio in the footer. In this FastAPI edition the button stays hidden. Open /#edit and enter the admin key each time to edit. Under Projects select Add project, enter a name and summary, add comma-separated technologies and optional HTTPS links, then choose an animation or upload your own cover. Clear the custom cover field to return to the animated preset. Experience supports multiple roles. Use Profile for contact, resume, picture and headline. About & skills holds the remaining sections. Click Save changes to apply every tab. A conflict means another tab saved first. Export your draft before reloading.

Images accept JPG, PNG or WebP. Resumes accept PDF. Each file can be up to 5 MB. Files are uploaded immediately, and saving creates the reference. Removing a reference does not erase old assets. Only upload material suitable for portfolio visitors. The included photo and PDF contain personal information.

## Storage and assistant

The FastAPI edition uses SQLite and uploaded files in data/ or PORTFOLIO_DATA. Keep this directory on persistent storage. Back up the whole directory with the server stopped. Export downloads just the current JSON, including asset paths. The private hosted version has separate cloud storage. Changes do not sync between those environments.

Ask AI includes an in-browser nearest-example intent classifier, weighted text retrieval, project comparison, follow-up context and skill matching. Try “Compare projects”, “Explain MeetMind”, “Its demo” or “Match a job description”. It only searches the displayed portfolio. It does not send job descriptions to an external LLM. Clear resets the conversation. Use English for best results.

web/portfolio.json holds initial content. After saving, the database takes priority. API documentation is at /docs.

## Interactive features

Use Cmd+K or Ctrl+K for navigation. Original project cards include sample workflows and clickable architecture. Voice playback is optional. Transcription is simulated. Polygot has four offline sample phrases and uses already-available browser translation models for other input. Live demo buttons open the actual external applications.

The assistant uses the browser LanguageModel API only when an on-device model is already available. It includes the last three turns in its prompt, keeps history in the current page and falls back to portfolio search on unsupported devices. Generated answers can be inaccurate. Clear resets the conversation. GitHub stats come from the public API for the saved profile. Recent activity uses up to 100 public events over 28 days, not private contributions. GitHub receives the visitor's network request.

In the editor, open Insights & inbox to read the 100 latest messages and view total per-tab visits, resume clicks and project interactions. These are raw counters, including owner activity. Contacts go to the database, not to an email service. Repeat submissions with the same email are limited to one per minute. Protect the data directory and backups because they include visitor messages. The hosted and local versions have separate databases.
