# AMA-MIDI

A collaborative piano roll editor for making MIDI sequences together in real time.

_\*AI supported me to generate README.md contents_ 😊

## What it does

- Draw notes on a piano roll grid, drag them around, edit them
- Work together with others in real time (WebSocket + Redis)
- Dark neon UI

---

## Architecture

### High-Level System Overview

```mermaid
graph TB
    subgraph Clients["🖥 Clients"]
        Browser1[Browser / User 1]
        Browser2[Browser / User 2]
        BrowserN[Browser / User N]
    end

    subgraph WebApp["🌐 Web App (Vite :5173)"]
        React[React + Redux Store]
        Canvas[Canvas Piano Roll]
        WSClient[Socket.IO Client]
    end

    subgraph API["⚙ API Server (Express :4000)"]
        REST[REST Routes<br/>auth / songs / notes]
        MW[Middleware<br/>JWT Auth / CSRF / Rate-Limit]
        WSServer[Socket.IO Server]
    end

    subgraph Data["🗄 Data Layer"]
        PG[(PostgreSQL :5433<br/>users / songs / notes / note_events)]
        Redis[(Redis :6379<br/>Socket.IO Adapter<br/>Contributor Presence)]
    end

    Browser1 & Browser2 & BrowserN -->|REST JSON| REST
    Browser1 & Browser2 & BrowserN <==>|WebSocket| WSServer
    REST --> MW --> PG
    WSServer <-->|Pub/Sub + Sets| Redis
    REST -->|emitToSong| WSServer
```

### Real-Time Collaboration Flow

```mermaid
sequenceDiagram
    actor U1 as User 1
    box Web App
    participant Store as Redux Store
    participant WS1 as Socket.IO
    end
    participant API as Express API
    participant Redis as Redis
    participant WSS as Socket.IO Server
    box Other Users
    participant WS2 as Socket.IO
    participant Store2 as Redux Store
    end
    actor U2 as User 2

    Note over U1,U2: User 1 creates a note
    U1->>Store: dispatch(createNote())
    Store->>API: POST /api/songs/:id/notes
    API->>API: Validate & persist to Postgres
    API-->>Store: 200 OK + note
    API->>WSS: emitToSong(NOTE_CREATED)
    WSS->>Redis: Publish to channel
    Redis->>WSS: Fan-out to song room
    WSS-->>WS2: NOTE_CREATED event
    WS2->>Store2: addNoteOptimistic()
    Store2-->>U2: Canvas re-renders with new note

    Note over U1,U2: Real-time presence & cursor tracking
    U1->>WS1: SONG_JOIN + CURSOR_MOVE
    WS1-->>Redis: sadd contributors + publish
    Redis-->>WSS: Fan-out
    WSS-->>WS2: USER_JOINED / CURSOR_MOVED
    Store2-->>U2: Show collaborator cursor
```

### Database Schema

```mermaid
erDiagram
    USERS {
        uuid id PK
        varchar email UK
        varchar password_hash
        varchar display_name
        varchar role
        boolean two_factor_enabled
        varchar two_factor_secret
    }
    SONGS {
        uuid id PK
        varchar title
    }
    NOTES {
        uuid id PK
        uuid song_id FK
        varchar title
        text description
        int track "1-8"
        decimal time "0-300"
        varchar color
        int version
    }
    NOTE_EVENTS {
        uuid id PK
        uuid note_id
        uuid song_id
        varchar action "create|update|delete"
        uuid user_id
        text payload
    }

    SONGS ||--o{ NOTES : contains
    SONGS ||--o{ NOTE_EVENTS : "audit trail"
    NOTES ||--o{ NOTE_EVENTS : tracks
    USERS ||--o{ NOTE_EVENTS : performs
```

---

## Getting started

You'll need Docker and Node.js 20+.

```bash
# Fire up everything
docker-compose up -d

# That's it - visit http://localhost:5173
```

Or run things manually:

```bash
yarn install
docker compose up -d postgres redis
cp apps/api/.env.example apps/api/.env
yarn db:migrate

# Terminal 1 - API
yarn workspace @ama-midi/api dev

# Terminal 2 - Web
yarn workspace @ama-midi/web dev
```

## Project Structure

```
ama-midi/
├── apps/
│   ├── api/                     # Express + Postgres + Socket.IO
│   │   └── src/
│   │       ├── db/              # Drizzle ORM schema & connection
│   │       ├── middleware/       # Auth, CSRF, validation, error handler
│   │       ├── routes/          # REST endpoints (auth, songs, notes)
│   │       ├── services/        # Business logic layer
│   │       ├── websocket/       # Socket.IO server + Redis adapter
│   │       ├── shared/          # Types, enums, DTOs shared across apps
│   │       └── utils/           # Logger, error helpers
│   └── web/                     # React + Canvas + Tailwind
│       └── src/
│           ├── components/      # PianoRoll, TopBar, BottomBar, etc.
│           ├── hooks/           # useWebSocket, useUndoRedo, usePlayback
│           ├── store/           # Redux slices (auth, notes, songs, etc.)
│           ├── services/        # API client & service abstractions
│           ├── helpers/         # Piano-roll math, audio, formatting
│           └── shared/          # Mirrors api/src/shared for DTOs/types
├── docker-compose.yml           # Postgres + Redis + API + Web
└── tests/                       # k6 performance scripts
```

## API at a glance

| What       | Where                   |
| ---------- | ----------------------- |
| Register   | POST /api/auth/register |
| Login      | POST /api/auth/login    |
| Songs CRUD | GET/POST /api/songs     |
| Notes CRUD | GET/POST /api/notes     |

Auth is JWT with optional 2FA. Notes have a unique (song, track, time) constraint so two people can't put a note in the same spot.

### WebSocket Events

| Event               | Direction       | Purpose                          |
| ------------------- | --------------- | -------------------------------- |
| `song:join`         | Client → Server | Join a song's collaboration room |
| `song:leave`        | Client → Server | Leave a song's room              |
| `note:created`      | Server → Client | New note broadcast to room       |
| `note:updated`      | Server → Client | Note edit broadcast to room      |
| `note:deleted`      | Server → Client | Note removal broadcast to room   |
| `user:joined`       | Server → Client | Collaborator entered the song    |
| `user:left`         | Server → Client | Collaborator left the song       |
| `contributors:list` | Bidirectional   | Full list of active contributors |
| `cursor:move`       | Bidirectional   | Live cursor position sharing     |

## Environment

See `apps/api/.env.example`. The defaults work for local dev.

## In future

- Share read/write/maintainer/owner permissions with collaborators/guests
- View diff song versions
- SSO auth
- Migrate the note_events table to another database (e.g. QuestDB, InfluxDB,...)
- Support adding an audio file to test the soundtrack song
- Track contributed via note_events & Redis
- Allow to fix the length of a song (duration -independent on notes' length,be currently always 300s)
- AI suggestion
  - upload an audio file, detect all notes for soundtrack via AI
- Export soundtrack file
