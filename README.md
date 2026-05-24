# Live Leaderboard

A small real-time-style leaderboard application built with React, Express, and Redis sorted sets. Users can add or subtract points, view the top 10 players, look up a player's rank, and reset the board.

## Features

- Display the top 10 players ordered by score
- Update a player's score by any numeric amount
- Award a quick `+1` point from the leaderboard
- Search for a player's current rank and score
- Refresh scores automatically every 3 seconds
- Reset the leaderboard

## Tech Stack

- Frontend: React 19 and Vite
- Backend: Node.js and Express
- Database: Redis with a sorted set named `leaderboard`
- Redis client: ioredis

## Project Structure

```text
09_live_leaderboard/
|-- backend/
|   |-- src/
|   |   `-- index.js
|   |-- package.json
|   `-- package-lock.json
|-- leaderboad-frontend/
|   |-- src/
|   |-- public/
|   |-- .env
|   |-- package.json
|   `-- vite.config.js
`-- README.md
```

Note: the frontend directory is currently named `leaderboad-frontend`.

## Prerequisites

- Node.js installed
- npm installed
- Redis running on `localhost:6379`, or a Redis URL supplied through `REDIS_URL`

## Getting Started

### 1. Start Redis

With Docker:

```bash
docker run --name leaderboard-redis -p 6379:6379 -d redis:latest
```

Or start an existing local Redis server on port `6379`.

### 2. Start the backend

```bash
cd backend
npm install
npm run dev
```

The API runs at `http://localhost:3000`.

To connect to a different Redis server:

```bash
REDIS_URL=redis://localhost:6379 npm run dev
```

In PowerShell:

```powershell
$env:REDIS_URL = "redis://localhost:6379"
npm run dev
```

### 3. Start the frontend

Open another terminal:

```bash
cd leaderboad-frontend
npm install
npm run dev
```

Open the local URL displayed by Vite, typically `http://localhost:5173`.

## Frontend API Configuration

The frontend uses:

```env
VITE_API_URL=/api
```

During local development, Vite proxies `/api` requests to `http://localhost:3000` and removes the `/api` prefix. This keeps frontend requests same-origin and avoids browser CORS issues.

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/leaderboard` | Get the top 10 ranked players |
| `POST` | `/leaderboard/score` | Add or subtract points for a player |
| `GET` | `/leaderboard/:userId/rank` | Get one player's rank and score |
| `POST` | `/post/:id/view` | Award one point to a player |
| `POST` | `/leaderboard/reset` | Delete all leaderboard scores |

## Example Requests

Add points to a player:

```bash
curl -X POST http://localhost:3000/leaderboard/score \
  -H "Content-Type: application/json" \
  -d "{\"id\":\"Asha\",\"score\":10}"
```

Get the leaderboard:

```bash
curl http://localhost:3000/leaderboard
```

Get a player's rank:

```bash
curl http://localhost:3000/leaderboard/Asha/rank
```

Reset all scores:

```bash
curl -X POST http://localhost:3000/leaderboard/reset
```

## Available Scripts

Backend:

```bash
npm run dev
```

Frontend:

```bash
npm run dev
npm run build
npm run lint
npm run preview
```

## How Redis Is Used

Player scores are stored in the Redis sorted set `leaderboard`. Each player ID is a member and their points are the score. Sorted-set commands allow the API to efficiently increment scores, return the highest-ranked players, and retrieve an individual player's position.
