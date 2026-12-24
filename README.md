<p align="center">
  <h1 align="center">🧠 PsychoAI</h1>
  <p align="center">
    <strong>Your AI-Powered Mental Wellness Companion</strong>
  </p>
  <p align="center">
    An intelligent emotional wellness platform that analyzes diary entries and provides non-medical psychological insights — with streamed reflections and optional provider failover.
  </p>
  <p align="center">
    <a href="https://psychoai.pythonanywhere.com/"><img src="https://img.shields.io/badge/🔗_Live_Demo-psychoai.pythonanywhere.com-blue?style=for-the-badge" alt="Live Demo"></a>
    <br/>
    <img src="https://img.shields.io/badge/python-3.12+-blue?logo=python&logoColor=white" alt="Python 3.12+">
    <img src="https://img.shields.io/badge/flask-3.x-black?logo=flask&logoColor=white" alt="Flask">
    <img src="https://img.shields.io/badge/AI-Gemini-4285F4?logo=google&logoColor=white" alt="Gemini AI">
    <img src="https://img.shields.io/badge/license-CC0_1.0-green" alt="License">
  </p>
</p>

---

## 📖 About

**PsychoAI** is a web-based emotional wellness tool designed to bridge the gap between daily psychological challenges and professional support. Users write diary entries enriched with check-in details (sleep hours, energy level, appetite, physical symptoms), and the AI analyzes the text to detect emotional patterns, assess risk levels, and deliver personalized well-being guidance — in the language of the entry.

> **⚠️ Disclaimer:** PsychoAI is **not** a medical tool. It provides general emotional insights and well-being guidance only. Always consult a licensed professional for medical advice.

---

## ✨ Features

### 🤖 AI Emotional Analysis
- Analyzes diary entries through Gemini, with optional Groq and Cerebras fallback, and validates the final JSON with Pydantic
- Scores **anxiety**, **stress**, and **depression** on a 0–10 scale
- Classifies emotional state into **Low / Medium / High** risk levels
- Detects **trigger words** that may indicate emotional distress
- Generates **personalized advice** and **2–4 actionable tasks** the user can implement immediately
- Flags cases that may need a **doctor's visit** with a detailed recommendation

### 🔐 Authentication & Security
- **Email/Password** registration with strong password policy (8+ chars, uppercase, number, symbol)
- **Google OAuth 2.0** sign-in for quick access
- **CSRF protection** via Flask-WTF on all forms
- Guest access with 10 shared AI requests per network per UTC day, or a personal Gemini key kept in tab storage
- Secure session management with HTTPOnly cookies

### 📊 Dashboard & History
- **User dashboard** for profile management (update name, email, delete account)
- **Conversation history** — browse and revisit all past analysis sessions
- **CSV export** — download your entire history as a structured CSV file
- **Previous session viewer** — reload and review any past conversation in the chat UI

### 🛡️ Admin Panel
- **Admin dashboard** — view account totals by sign-in method, the five newest accounts and the number of legacy server reflections
- **User management** — search, browse, and delete user accounts
- **Admin authentication** — separate login flow for admin access

---

## 🛠️ Tech Stack

| Layer           | Technology                                                                 |
| --------------- | -------------------------------------------------------------------------- |
| **Backend**     | Flask 3.x · Flask-Session · Flask-WTF · CSRFProtect                        |
| **AI Engine**   | Gemini, Groq and Cerebras via HTTPX streaming                             |
| **Database**    | SQLite (via `sqlite3`)                                                     |
| **Auth**        | Werkzeug (password hashing) · Google OAuth 2.0 (`google-auth`)             |
| **Validation**  | Pydantic (AI response schemas) · WTForms · CSRF tokens                     |
| **Frontend**    | Jinja2 Templates · HTML · CSS · JavaScript                                 |
| **Deployment**  | PythonAnywhere                                                             |

---

## 📁 Project Structure

```
PsychoAI/
├── main.py                  # Flask app — routes, auth, admin, API
├── base_ai/
│   ├── __init__.py
│   └── psycho.py            # PsychoAnalyzer — Provider streaming and Pydantic validation
├── templates/
│   ├── home.html             # Landing page
│   ├── login.html            # Login page (email + Google OAuth)
│   ├── register.html         # Registration page
│   ├── chat.html             # Chat interface for diary analysis
│   ├── shell.html            # Shared Play application shell
│   ├── history.html          # Session history viewer
│   ├── admin_login.html      # Admin login
│   ├── admin_dashboard.html  # Admin dashboard
│   ├── admin_users.html      # Admin user management
│   └── 404.html              # Custom 404 page
├── frontend/landing/         # Play pages, workspace and admin
├── static/                   # Static assets (CSS, JS, images)
├── requirements.txt          # Python dependencies
├── .env                      # Environment variables (not tracked)
└── LICENSE                   # CC0 1.0 Universal
```

---

## 🚀 Getting Started

### Prerequisites

- **Python 3.12+**
- A configured provider or a personal Gemini key for live responses
- *(Optional)* A [Google OAuth 2.0 Client ID](https://console.cloud.google.com/apis/credentials) for Google Sign-In

### Installation

```bash
# Clone the repository
git clone https://github.com/Mhkh2642009/OL-IV.git
cd OL-IV

# Create and activate a virtual environment
python -m venv venv
source venv/bin/activate   # Linux / macOS
venv\Scripts\activate      # Windows

# Install dependencies
pip install -r requirements.txt
```

### Configuration

### Guest access and streaming

Choose **Continue as guest** at `/guest`. Home shows the remaining allowance, reset time, privacy details and a shortcut to **Settings → AI**. The standalone frontend runs sample replies only. Run Flask for live replies.

Configure shared keys in the process environment or an untracked project-root `.env`. Never use Vite variables for secrets. Missing providers are skipped. Set `GOOGLE_CLIENT_ID` separately for optional account sign-in.

| Order | API | Default model | Server configuration |
| --- | --- | --- | --- |
| 1 | [Gemini](https://ai.google.dev/gemini-api/docs/pricing) | `gemini-3.1-flash-lite` | `GEMINI_API_KEY`, optional `GEMINI_MODEL` |
| 2 | [Groq](https://console.groq.com/docs/rate-limits) | `openai/gpt-oss-120b` | `GROQ_API_KEY`, optional `GROQ_MODEL` |
| 3 | [Cerebras](https://inference-docs.cerebras.ai/models/overview) | `gpt-oss-120b` | `CEREBRAS_API_KEY`, optional `CEREBRAS_MODEL` |

Use free-only projects and verify limits with each provider. An API key can be attached to a paid plan. The app cannot verify billing status. Use fictional, non-sensitive samples for free-tier testing. [Google’s unpaid service terms](https://ai.google.dev/gemini-api/terms) prohibit submitting personal, confidential or sensitive information.

The browser asks for consent on first use in a tab and when the provider selection changes. Shared mode retries in order. Backup skips Gemini. Personal mode sends the tab’s key to Gemini through Flask and never falls back to shared services. The format check runs locally. The first live request tests the actual key. A failed attempt may already have sent the entry and recent context to a provider. Stopping cannot recall that data.

New journal records and saved reflections live in browser storage. Clearing site data can erase them. Anyone with access to that browser profile may see them. The reflection API processes submitted content and personal keys transiently. It writes neither to SQLite nor to server sessions. Existing account records, older history, historical encrypted keys and sign-in sessions remain separate. Check proxy and hosting logs before making any retention claims.

`GET /guest_verification` returns the available providers, remaining uses and a challenge derived from the UTC day and socket address (IPv6 /64). Send the challenge as `X-Guest-Token` with JSON to `POST /analyze`, without cookies. One reservation covers the entire fallback chain. Total provider failure refunds it. A disconnected request can still count. The counter is in memory per process, resets on restart and rolls over at midnight UTC. Devices sharing a public address share the limit. Use a single process with direct client addresses for local testing. Multiple workers and reverse proxies require a shared counter and trusted proxy configuration for consistent enforcement.

Set `Accept: application/x-ndjson` for streaming. Each `start` clears the previous attempt, `preview` updates text and a restricted, locally rendered Mermaid flowchart, and `complete` delivers the validated result. Disable proxy buffering for this endpoint. The default response is JSON.

### Run

```bash
python main.py
```

The app will be available at **http://127.0.0.1:5000**.

---

## 🧭 Usage Flow

1. Continue as a guest or sign in.
2. Choose shared access or add a personal Gemini key.
3. Request a reflection in chat or the Writing Studio using a non-sensitive example.
4. Review the streamed text and optional diagram. Reopen saved entries in the same browser profile.

---

## Local account integration

Run Flask for real accounts. The standalone frontend build remains a preview. Flask initializes account metadata beside the existing users table on startup. Back up an existing database before upgrading. Previously issued plain user ID cookies are ignored. Sign in again to start a new session.

- Set a stable random `SECRET_KEY` outside the repository for form and recovery tokens across restarts. Set `SESSION_COOKIE_SECURE=1` on HTTPS. Remember me keeps the server-side session for up to 30 days between visits.
- Google sign-in requires `GOOGLE_CLIENT_ID` and an authorized browser origin. Password accounts keep their original login method.
- Password recovery requires an HTTPS `PUBLIC_URL`, `SMTP_HOST` and `SMTP_FROM`. Configure `SMTP_PORT` (implicit TLS, default 465) and `SMTP_USER` with `SMTP_PASSWORD` if needed. Links expire after 15 minutes. Without mail settings the login form offers local password help.
- Guests and accounts have separate local journals, chat histories and profile preferences. Signing out leaves local writing on the device. Sign in again on the same browser origin to reopen it. Browser storage is not encrypted by the app. Account deletion clears its server records and attempts to clear that account’s local data in the current browser. Other devices retain local copies.
- Run `venv/bin/python -B -m unittest discover -s tests` from the repository root. In `frontend`, run `npm run build:static`, `node tests/user-accounts.mjs` and `node tests/analysis-stream.mjs`. The tests use temporary databases and simulated providers.

### Local admin access

Flask supports one administrator. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD_HASH` in the private server environment and restart Flask. Without configuration the admin form is disabled. Generate the Werkzeug hash locally with the command below and preserve the literal dollar signs in the result.

```sh
venv/bin/python -c 'from getpass import getpass; from werkzeug.security import generate_password_hash; print(generate_password_hash(getpass("Admin password: ")))'
```

Open `/admin-login` in a separate browser profile. Signing in replaces any user session in that browser. Admin sessions expire after 30 minutes. Changing either configured value invalidates existing admin sessions. Five failed password checks in five minutes block further attempts for that address until the window resets. The limiter is local to a single process. Use shared limits across workers before scaling out.

User deletion requires the exact account email and the administrator password. It removes the account and server history, invalidates account access and leaves device-local journals untouched. Search terms appear in URLs, so restrict access to request logs. Run `node tests/admin.mjs` from `frontend` after building the landing bundle to test with an isolated database.

### Local preview ports

The local previews share the admin service running on loopback port 5196. Open `/admin-login` on 5000, 5193, 5194, 5195 or 5196. The address stays on the selected port. The admin pages always manage the 5196 database and shared provider configuration. The other previews keep their own journal origins and account data. Browsers share cookies across ports on the same hostname, so signing out of admin on one port also signs out of admin on the others.

For a local Flask launch, set `PSYCHOAI_LOCAL_ADMIN=1` in the untracked `.env.local` file to use the 5196 service on loopback. Explicit admin credentials take precedence. Leave this flag unset outside local development. For the static preview, `PSYCHOAI_LOCAL_ADMIN=1 npm run preview:studio` in `frontend/` enables the local proxy. The built static site contains no admin backend. For the guest and account previews run `frontend/preview-flask.py` with port 5000, 5194 or 5195 from the corresponding private runtime directory using absolute paths to the project interpreter and script. Back up each database outside its runtime directory before replacing a preview service. The admin service must be running for these local proxies to work.

### Shared AI keys and usage

Use `/admin-keys` to add or replace one shared key per provider. Set a stable private `FERNET_KEY` before saving. Generate it once with `venv/bin/python -c 'from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())'` and store it separately from the database. Keep the working directory private and persistent. The app writes encrypted overrides and daily counts to `.psychoai/shared.sqlite3` there. If the encryption key changes, locked providers are skipped.

A saved key takes priority over the environment key. Pausing skips the provider. Removing a saved key leaves an existing environment key paused until explicitly enabled. Saving never sends a test request. Verify free-tier limits and billing in the provider account.

Usage counts completed, failed and interrupted shared attempts by provider and UTC day, including retries. Personal requests are excluded. The seven-day view groups attempts across key replacements and updates on page load. Counts are independent of the per-network allowance. No prompt, IP address, user ID or response is included in these aggregates.

## 🔗 Main Routes

| Route               | Purpose                                      |
| ------------------- | -------------------------------------------- |
| `/`                 | Landing page                                 |
| `/register`         | Create a user account                        |
| `/login`            | Email/password or Google login               |
| `/setup-api-key`    | Set a Gemini key for this tab               |
| `/n/chat`           | Start a new analysis session                 |
| `/p/chat?chpaV1=...` | Reopen a previous analysis session           |
| `/history`          | Browse this profile’s local journal                  |
| `/download_history` | Export legacy account history as CSV                        |
| `/dashboard`        | Open the personal workspace         |
| `/settings?section=account` | Edit profile, security, exports and deletion |
| `/account/history` | Read earlier account reflections |
| `/logout` | End the current session with a protected POST |
| `/admin-keys`       | Shared provider keys and usage                |
| `/admin-login`      | Admin login page                             |
| `/admin-dashboard`  | Admin metrics overview                       |
| `/admin-users`      | Admin user search and management             |

---

## 🔑 How It Works

```mermaid
flowchart LR
    A[User writes diary entry] --> B[Adds check-in details]
    B --> C[Stream from the first available authorized provider]
    C --> D[Structured JSON response via Pydantic]
    D --> E[Scores & risk level displayed]
    D --> F[Reflection and Mermaid diagram]
    D --> G[Actionable tasks generated]
    D --> H{Doctor needed?}
    H -->|Yes| I[Doctor recommendation shown]
    H -->|No| J[Preventive advice shown]
```

---

## 🧪 Development Notes

- Run `python -B -m unittest discover -s tests` for the API tests. From `frontend`, run `npm run build:static` then `node tests/analysis-stream.mjs` for the isolated browser test with simulated provider streams.
- The app currently uses filesystem-backed Flask sessions in `flask_session/`.
- Keep the database, admin configuration and session files out of release bundles.
- Do not commit `.env`, local database files, virtual environments, or generated session files.

---

## 📄 License

This project is released under the [CC0 1.0 Universal](LICENSE) license — free to use, modify, and distribute without restriction.
