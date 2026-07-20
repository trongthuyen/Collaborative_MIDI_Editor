# api

The backend - Express server with Postgres, Redis, and Socket.IO.

## Run it

```bash
cp .env.example .env
yarn db:generate
yarn db:migrate
yarn dev        # starts on :4000
```

## Stack

- **Express** - HTTP routes
- **Drizzle ORM** - talks to Postgres
- **Socket.IO** - real-time stuff, scaled with Redis pub/sub
- **JWT** - auth with optional TOTP 2FA
- **Zod** - request validation

## Folder layout

```
src/
├── server.ts          # entry point
├── routes/            # HTTP handlers
├── services/          # business logic
├── middleware/         # auth, csrf, validation, error handling
├── db/                # Drizzle schema + connection
├── websocket/         # Socket.IO + Redis adapter
├── ai/                # pluggable AI providers
└── utils/             # custom errors, logger
```
