# AMA-MIDI

A collaborative piano roll editor for making MIDI sequences together in real time. Built for fun, not for suits.

## What it does

- Draw notes on a piano roll grid, drag them around, edit them
- Work together with others in real time (WebSocket + Redis)
- Listen to your sequence play back (Web Audio API)
- Get AI suggestions for what note to add next
- Dark neon UI because... why not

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

## What's inside

```
ama-midi/
├── apps/
│   ├── api/          # Express + Postgres + Socket.IO
│   └── web/          # React + Canvas + Tailwind
├── docker-compose.yml
└── tests/            # k6 performance scripts
```

## API at a glance

| What       | Where                     |
| ---------- | ------------------------- |
| Register   | POST /api/auth/register   |
| Login      | POST /api/auth/login      |
| Songs CRUD | GET/POST /api/songs       |
| Notes CRUD | POST /api/songs/:id/notes |
| AI suggest | POST /api/ai/suggest      |

Auth is JWT with optional 2FA. Notes have a unique (song, track, time) constraint so two people can't put a note in the same spot.

## Environment

See `apps/api/.env.example`. The defaults work for local dev.
