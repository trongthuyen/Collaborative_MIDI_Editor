FROM node:24-alpine AS base
WORKDIR /app

FROM base AS deps
COPY package.json yarn.lock ./
COPY apps/web/package.json ./apps/web/
RUN yarn install --frozen-lockfile

FROM deps AS dev
COPY . .
EXPOSE 5173
ENV VITE_API_TARGET=http://api:4000
CMD ["yarn", "workspace", "@ama-midi/web", "dev"]
