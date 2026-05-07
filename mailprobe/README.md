# MailProbe - Email Validation SaaS

A full-stack email validation application built as a ZeroBounce clone. Validates email addresses through syntax checking, disposable domain detection, MX record lookup, and SMTP verification.

## Tech Stack

- **Backend**: Node.js + Express
- **Frontend**: React + Vite + Tailwind CSS
- **Database**: MongoDB
- **Queue**: p-queue for concurrency control

## Project Structure

```
mailprobe/
├── mailprobe-backend/         # Express API server
│   ├── index.js               # Main server entry
│   ├── db.js                  # MongoDB models & connection
│   ├── .env                   # Environment configuration
│   ├── package.json           # Backend dependencies
│   └── routes/
│       ├── validate.js        # Single & bulk validation endpoints
│       └── jobs.js            # Job status & results endpoints
└── mailprobe-frontend/        # React SPA
    ├── src/
    │   ├── App.jsx            # Main app with tab layout
    │   ├── main.jsx           # React entry point
    │   ├── index.css          # Tailwind styles
    │   ├── hooks/
    │   │   └── useValidation.js  # Validation API hook
    │   └── components/
    │       ├── SingleValidator.jsx
    │       ├── BulkValidator.jsx
    │       ├── ResultsTable.jsx
    │       ├── StatsBar.jsx
    │       └── StatusBadge.jsx
    ├── package.json           # Frontend dependencies
    └── vite.config.js         # Vite configuration
```

## Prerequisites

- Node.js 18+ installed
- MongoDB running locally (or update MONGO_URI in .env)
- Port 4000 available for backend
- Port 3000 available for frontend

## Setup Instructions

### 1. Backend Setup

```bash
cd mailprobe-backend
npm install
```

Create a `.env` file (or use the provided one):
```
PORT=4000
MONGO_URI=mongodb://127.0.0.1:27017/mailprobe
FROM_EMAIL=test@mailprobe.io
EHLO_NAME=mailprobe.io
SMTP_TIMEOUT=8000
MAX_CONCURRENCY=20
```

Start the backend server:
```bash
npm run server
# or
npm run dev
```

The API will be available at `http://localhost:4000`

### 2. Frontend Setup

```bash
cd mailprobe-frontend
npm install
```

Start the development server:
```bash
npm run dev
```

The app will be available at `http://localhost:3000`

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/validate/single` | Validate one email, returns result immediately |
| POST | `/api/validate/bulk` | Accept `{ emails: [...] }`, creates job, returns `jobId` |
| GET | `/api/jobs/:jobId` | Get job progress `{ total, completed, status }` |
| GET | `/api/jobs/:jobId/results` | Get full results array |
| GET | `/api/jobs/:jobId/download` | Download results as CSV |
| GET | `/api/stats` | Get overall stats from database |

## Email Validation Process

Each email goes through these steps in order:

1. **Syntax Check** - Validates against regex pattern
2. **Disposable Domain Check** - Rejects known disposable domains (mailinator, tempmail, etc.)
3. **MX Record Lookup** - Uses `dns.promises.resolveMx()`, caches in MongoDB with 72hr TTL
4. **SMTP Handshake** - Connects to MX server on port 25, sends EHLO/MAIL FROM/RCPT TO commands
5. **Catch-all Detection** - Tests if domain accepts all addresses

## Result Classifications

| Status | Description |
|--------|-------------|
| `valid` | SMTP code 250 - email exists |
| `invalid` | Code 550/551/553 or "User unknown" message |
| `catch-all` | Domain accepts all addresses |
| `disposable` | Known disposable email domain |
| `spamhaus_block` | SMTP response contains "spamhaus" |
| `outlook_block` | SMTP response contains "sender.office.com" |
| `ip_blacklist` | Message contains "banned sending IP" or "reputation" |
| `connection_error` | Socket timeout or DNS failure |
| `syntax_error` | Failed regex validation |
| `unknown` | Everything else |

## Features

- **Single Email Validation** - Instant validation with detailed results
- **Bulk Email Validation** - Process thousands of emails with progress tracking
- **CSV Export** - Download validation results as CSV
- **Real-time Stats** - Dashboard showing validation statistics
- **Connection Pooling** - Reuses SMTP connections (max 40 recipients per connection)
- **MX Caching** - Caches MX records for 72 hours to reduce DNS queries
- **Concurrency Control** - Processes up to 20 validations in parallel

## Development

### Backend Development

```bash
cd mailprobe-backend
npm run server
```

Uses nodemon for auto-restart on file changes.

### Frontend Development

```bash
cd mailprobe-frontend
npm run dev
```

Vite provides hot module replacement for fast development.

## Production Deployment

### Backend

```bash
cd mailprobe-backend
npm start
```

### Frontend

Build for production:
```bash
cd mailprobe-frontend
npm run build
```

Serve the `dist/` folder with any static file server.

## License

MIT
