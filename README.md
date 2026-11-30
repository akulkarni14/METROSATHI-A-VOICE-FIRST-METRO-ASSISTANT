# MetroSathi

### A multilingual voice companion for Nagpur Metro

MetroSathi helps passengers plan journeys across Nagpur Metro's Orange and Aqua lines using speech, text, or station selectors. It combines multilingual guidance with deterministic routing, workbook-backed token fares, and published train schedules imported from the supplied line PDFs.

**Runs with Docker Compose. No API keys, paid speech account, or user sign-in required.**

## Features

- English, Hindi and Marathi interface, with support for mixed-language station requests.
- Voice recording with automatic submission after a pause, visible transcripts and mandatory station confirmation.
- Routes across 37 stations, with terminal directions, stop-by-stop guidance and interchange at Sitabuldi.
- Token fares from the supplied fare matrix.
- Direction-specific published schedules with source PDF links.
- Self-hosted spoken responses in English, Hindi and Marathi; no system voice installation is required.
- Session-based journey saving and cancellation.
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

## How to use

1. Choose English, Hindi, or Marathi and start a session.
2. Tap the microphone and speak. Recording submits after a short pause; tap again to submit immediately. Typing and station selectors are also available.
3. Check the recognized stations and confirm or correct them.
4. Review the route, fare, direction and published schedule for each line.
5. Optionally save the journey plan. Saving does not take payment or issue a travel ticket.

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
    |-- Faster-Whisper: speech recognition
    |-- Conversation: station matching and confirmation
    |-- Network: deterministic shortest-stop routing
    |-- Fares: exact token-fare lookup
    |-- Timetables: published passenger trip times
    '-- Session state: language, route and saved plan
```

Speech recognition interprets audio; the backend calculates routes independently using breadth-first search over the station graph. Ambiguous matches require a station choice. Changing a station clears the previous route and saved-plan confirmation.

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

Times are displayed in **Asia/Kolkata (IST)**. Interchange journeys show schedules separately for each leg; independently listed departures do not guarantee a connection. Platform numbers are not displayed.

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

The default speech service runs **Faster-Whisper with the multilingual small model**, using CPU INT8 inference on the API server. The Docker build downloads the public model. Transcription requires no paid API.

Microphone capture requests mono audio, echo cancellation and noise suppression where supported. Recording submits approximately 1.4 seconds after detected speech stops, or when the passenger taps Stop. Hindi/Marathi selection guides recognition; English mode uses language detection. Audio is processed in memory and is not saved by the application.

Browser recognition is optional and depends on the browser's speech service. By default, spoken replies are generated by the API with the bundled eSpeak NG engine in English, Hindi and Marathi, so they do not depend on voices installed in the browser or operating system. Text replies are always displayed alongside playback.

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
| GET | `/api/voice/capabilities` | Available speech provider. |
| POST | `/api/sessions` | Create a session in en, hi or mr. |
| POST | `/api/sessions/{id}/turn` | Input, selection, confirmation or cancellation. |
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

MetroSathi is an independent journey-planning application. It provides routes, dataset-backed fares and published timetable information. It does not provide live operational tracking, payments, QR tickets or gate access. Saved journey plans are not travel tickets.


