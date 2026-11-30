# MetroSathi

### A multilingual voice companion for Nagpur Metro

MetroSathi helps passengers plan journeys across Nagpur Metro's Orange and Aqua lines using speech, text, or station selectors. It combines multilingual guidance with deterministic routing, workbook-backed token fares, and published train schedules imported from the supplied line PDFs.

**Runs with Docker Compose. No API keys, paid speech account, or user sign-in required.**

## Features

- English, Hindi and Marathi interface, with support for mixed-language station requests.
- Browser or self-hosted voice input, automatic submission after a pause, visible transcripts and mandatory station confirmation.
- Routes across 37 stations, with terminal directions, stop-by-stop guidance and interchange at Sitabuldi.
- Verified token fares from the supplied fare matrix, displayed before booking and included in spoken guidance.
- The next three relevant departures based on the user's device time, with an option to expand the full published schedule and open source PDFs.
- Selectable Small and Medium Faster-Whisper recognition; optional Large-v3-turbo can be included at build time.
- Piper-first self-hosted neural speech in English, Hindi and Marathi, with browser voice as a selectable fallback.
- Voice-driven ticket-booking demonstration in all three languages, with transparent payment and validity disclosure.
- Responsive desktop/mobile layouts and a schematic metro map.

## Quick start

Install Docker Desktop and start its Linux container engine. Open a terminal in the project directory:

```powershell
docker compose up -d --build
```

Open **http://localhost:8080**. The first build downloads the public speech model and may take several minutes. Later starts reuse the image. No local `.env` file is required.

| Command | Purpose |
| --- | --- |
| `docker compose up -d` | Start existing containers. |
| `docker compose up -d --build` | Apply source or data changes. |
| `docker compose ps` | Check service status. |
| `docker compose logs --tail=100 api` | Inspect API logs. |
| `docker compose down` | Stop containers; project files remain. |

After rebuilding, refresh the browser with **Ctrl+F5**.

If the frontend still shows an older interface, rebuild the web container without using its cache:

```powershell
docker compose down
docker compose build --no-cache web
docker compose up
```

Small and Medium recognition models are included by default. To include the much larger optional model, set `INSTALL_LARGE_MODEL=true` before building. The frontend disables Large when it is not present in the image. The app starts and shows its main screen without a `.env` file; `.env.example` documents every supported variable with non-secret placeholders.

Piper voice models and their model cards are bundled under `/app/piper-voices`. The Marathi `mr_IN-google-medium` voice is distributed under CC BY-SA 4.0; retain its model card and attribution when redistributing the image.

## How to use

1. Choose English, Hindi, or Marathi and start a session.
2. In **Voice settings**, choose browser or self-hosted recognition, the Whisper Small/Medium/Large quality level, and Piper or browser speech output.
3. Tap the microphone and speak. Recording submits after a short pause; tap again to submit immediately. Typing and station selectors are also available.
4. Check the recognized stations and confirm or correct them.
5. Review the route, verified fare, direction, and the next departures. Use **View full schedule** when needed.
6. Select **Book ticket**, or say “book ticket” (or its Hindi/Marathi equivalent), then confirm. The displayed ticket is a demonstration and is not valid for travel; no payment is collected. Live ticket issuance, secure payments, and official student concessions are planned subject to metro-operator integration and approval.

Example requests:

```text
Sitabuldi to Airport South
Sitabuldi se Airport South jaana hai
सीताबर्डी से एयरपोर्ट साउथ जाना है
सीताबर्डी वरून विमानतळ साऊथ ला जायचे आहे
Prajapati Nagar to Khapri
```

Select Hindi for predominantly Hindi/Hinglish speech and Marathi for Marathi/Minglish. Check the transcript and station confirmation before accepting a route.

## Architecture

```text
React + TypeScript browser interface
    |
    | microphone / text / station selection
    v
Nginx: static frontend + same-origin API proxy
    |
    v
FastAPI
    |-- Faster-Whisper: selectable Small, Medium or optional Large recognition
    |-- Piper: self-hosted multilingual speech output
    |-- Conversation: station matching and confirmation
    |-- Network: deterministic shortest-stop routing
    |-- Fares: exact token-fare lookup
    |-- Timetables: published passenger trip times
    '-- Session state: language, route and demonstration booking
```

Speech recognition interprets audio; the backend calculates routes independently using breadth-first search over the station graph. Ambiguous matches require a station choice. Changing a station clears the previous route and booking confirmation.

## Project structure

```text
apps/
  api/
    app/                 API, conversation, routing, timetable and speech logic
    tests/               Backend regression tests
    Dockerfile
    requirements.txt
  web/
    src/                 React interface, voice controls and metro map
    tests/               Desktop/mobile browser tests
    Dockerfile
data/
  network.json           Canonical station names, aliases and connectivity
  fares.json             Imported token fares
  timetables.json        PDF metadata and schedule interpretation
  schedules.json         Imported passenger trip times
scripts/
  import_stations.py     Station workbook importer
  import_fares.py        Fare workbook importer
  import_timetables.py   PDF schedule importer
infra/nginx.conf         Frontend server and API proxy
compose.yaml             Application deployment
compose.dev.yaml         Source-mounted development environment
```

## Data and schedules

| Source | Use |
| --- | --- |
| `nagpur_metro_stations_multilingual.xlsx` | Station names, aliases, line membership and order. |
| `nagpur_metro_fare_matrix.xlsx` | Token fares from 1,444 directed lookup rows. |
| `Metro_orange_line.pdf` | Orange Line scheduled passenger trips in both directions. |
| `Metro_Aqua_Line.pdf` | Aqua Line scheduled passenger trips in both directions. |

The Orange Line has 18 stations and the Aqua Line has 20. Sitabuldi belongs to both, giving 37 distinct stations and 36 adjacent connections.

Timetable values are **published scheduled times**, not live train tracking or delay predictions. The PDFs carry 2024 effective-date headers, and the Aqua document contains two different headers. These source dates are retained rather than presented as confirmation of today's service calendar.

Each timetable column represents a trip. The import preserves station times and source-page references. Depot movements and non-passenger annotations are excluded. Blank station cells remain missing; no constant service frequency is assumed. The Aqua label `Ambazari Lake/View` maps to `Dharampeth College` at its corresponding network position.

Times are displayed in **Asia/Kolkata (IST)**. Journey cards initially show up to three departures at or after the user's current device time and provide a button to expand the full applicable schedule. Interchange journeys show schedules separately for each leg; independently listed departures do not guarantee a connection. Platform numbers are not displayed.

### Rebuild datasets

From the project root with Python 3.12+:

```powershell
python scripts/import_stations.py
python scripts/import_fares.py
python -m pip install pymupdf==1.25.5
python scripts/import_timetables.py
```

Review generated data and run the backend suite before rebuilding the application. Preserve the original workbooks and PDFs so imports remain reproducible.

## Voice processing

Self-hosted recognition uses **Faster-Whisper** with CPU INT8 inference on the API server. Small and Medium are bundled in the standard Docker image; Large-v3-turbo is an optional build. The selected quality can be changed in the frontend, and transcription requires no paid API or key. Browser recognition is also available when the browser supports it.

Microphone capture requests mono audio, echo cancellation and noise suppression where supported. Recording submits approximately 1.4 seconds after detected speech stops, or when the passenger taps Stop. Hindi/Marathi selection guides recognition; English mode uses language detection. Audio is processed in memory and is not saved by the application.

Speech output is independently selectable. **Piper neural voice** is the default and is attempted first, using bundled English, Hindi and Marathi models. If Piper is unavailable, the app falls back to a matching browser voice. Selecting **Browser voice** reverses that preference order. Playback uses one provider at a time to avoid overlapping or interrupted speech. Text replies are always displayed alongside playback.

### Fallback behavior

| Capability | Normal path | Fallback or recovery |
| --- | --- | --- |
| Spoken replies | Bundled self-hosted Piper voice for the selected language | If Piper cannot play, the app tries a matching browser `speechSynthesis` voice. Selecting Browser voice reverses the order: browser first, then Piper. |
| Speech recognition | The provider selected under **Voice input** | Browser recognition is not silently replaced with another service. If the browser API is unavailable, blocked, or cannot connect, the interface reports the reason and you can select **Self-hosted speech · no key needed**. |
| Self-hosted recognition | Faster-Whisper Small by default | Medium or optional Large can be selected for quality. If the selected model is not installed, it is disabled in the selector rather than failing at runtime. |
| Audio playback | One active playback provider at a time | A new reply stops the previous reply first, preventing overlapping or stammering audio. If neither provider can start, the text response remains visible and the interface offers **Listen again**. |

This is intentionally explicit: browser recognition is an opt-in browser service, while self-hosted recognition is the predictable no-key path. Speech-output fallback is automatic because it does not change how the passenger's audio is transcribed.

Recognition quality varies with code-switching, pronunciation, microphone quality and background noise. CPU inference is not instantaneous. Explicit confirmation lets the passenger correct an inaccurate transcript before route calculation.

## Development

### Docker development environment

```powershell
docker compose -f compose.yaml -f compose.dev.yaml up --build
```

| Address | Service |
| --- | --- |
| http://localhost:5173 | Vite frontend |
| http://localhost:8000/docs | Interactive API documentation |
| http://localhost:8000/api/health | API health |

### Local development

Use Python 3.12+, Node.js 22+ and npm. From the project root:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r apps/api/requirements.txt
$env:WHISPER_MODEL = 'small'
.\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir apps/api --host 127.0.0.1 --port 8000
```

In another terminal:

```powershell
cd apps/web
npm ci
npm run dev
```

If PowerShell blocks npm scripts, use `npm.cmd` and `npx.cmd`.

## Testing

From the project root, with the API dependencies installed:

```powershell
python -m pytest apps/api/tests -q
```

From `apps/web`:

```powershell
npm ci
npm run build
npx playwright install chromium
```

With the Docker app running at port 8080:

```powershell
npx playwright test --config playwright.docker.config.ts
```

The suites cover routing, fares, timetable lookups, multilingual station parsing, confirmation, cancellation, session isolation and responsive browser flows. Speech browser tests simulate microphone events; they do not measure real-world transcription accuracy.

## API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Health and station count. |
| GET | `/api/network` | Canonical station network. |
| GET | `/api/timetables` | Published schedule metadata. |
| GET | `/api/timetables/{line}/pdf` | Original Orange/Aqua PDF. |
| GET | `/api/voice/capabilities` | Installed recognition models and defaults. |
| POST | `/api/sessions` | Create a session in en, hi or mr. |
| POST | `/api/sessions/{id}/turn` | Input, route confirmation, booking or cancellation. |
| POST | `/api/sessions/{id}/transcribe` | Transcribe audio. |

A confirmed route includes its station sequence, line legs, interchange, token fare and published timetable details.

## Public deployment

Run both containers behind HTTPS, forwarding to web port 8080. Set `ALLOWED_ORIGINS` to the exact public origin, such as `https://metro.example.org`. This is configuration, not a secret. Microphone access requires HTTPS outside localhost.

The Python speech service needs a container-capable server; static-only hosting is insufficient. Start with 4 GB RAM and 2-4 CPU cores, then measure latency and memory on the deployment host.

Sessions expire after one hour and are stored in memory. Restarting the API clears them. The application uses a single API process, a 500-session cap, a 5 MB audio-upload limit, a 30-second decoded-audio limit and one concurrent transcription job. Multiple API workers would require shared sessions and rate limiting.

## Troubleshooting

| Symptom | Resolution |
| --- | --- |
| Docker cannot connect | Start Docker Desktop and wait for the Linux engine. |
| Port 8080 is occupied | Stop the conflicting service or adjust the port mapping and allowed origin. |
| Microphone blocked | Allow microphone permission and use localhost or HTTPS. |
| Browser speech cannot connect | Select self-hosted speech. |
| Recognition is busy | Wait for the active transcription to complete, then retry. |
| Hindi/Marathi playback is unavailable | Rebuild with `docker compose up -d --build`, then hard-refresh the browser. |
| Old interface after changes | Rebuild containers and hard-refresh the browser. |

## Scope

MetroSathi is an independent journey-planning application. It provides routes, dataset-backed fares and published timetable information. Its displayed booking is a demonstration only and is not valid for travel. The current release does not provide live operational tracking, payment processing, QR tickets or gate access. Live ticket issuance, secure payments, and official student concessions are future plans subject to integration with and approval from the metro operator.
