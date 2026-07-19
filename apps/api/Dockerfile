FROM node:24-alpine AS base
WORKDIR /app
RUN corepack enable && corepack prepare yarn@1.22.22 --activate

FROM base AS deps
COPY package.json yarn.lock turbo.json ./
COPY apps/api/package.json ./apps/api/
RUN yarn install --frozen-lockfile

FROM deps AS builder
COPY . .
RUN yarn workspace @ama-midi/api build

FROM base AS runner
WORKDIR /app
COPY --from=builder /app/apps/api/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/apps/api/package.json ./
COPY --from=builder /app/apps/api/drizzle.config.ts ./
COPY --from=builder /app/apps/api/src/db ./src/db

EXPOSE 4000

# Run db:push before starting the server
CMD npx drizzle-kit push:pg && npx tsx dist/server.js
