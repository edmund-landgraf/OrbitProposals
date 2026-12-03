# Orbit Console

Orbit Console is the small platform-admin web app. It has a React web layer, an Express JSON API, and its own Prisma/PostgreSQL persistence for sessions and audit history. It reads tenant organization data from one configured Proposal Manager API. It does not run or expose an MCP server.

## Local setup

1. Copy `.env.example` to `.env` and set the Postgres URL, operator login, session secret, and optional Proposal Manager URL/admin token.
2. Install dependencies with `npm install` from this directory.
3. Run `npm run db:generate` and `npm run db:migrate`.
4. Start the API and web dev server with `npm run dev`.

The web UI runs on port 3400 and proxies `/api` to port 3401. In production, the root Orbit web server exposes it at `/console` and forwards `/console-api/*` to the API process. If Proposal Manager settings are absent or unreachable, the dashboard stays usable and shows an explicit empty/disconnected state. The admin token is only read by the server and is never sent to the browser.

## Proposal Manager contract

The first integration reads `GET /api/v1/admin/orgs` using a server-side bearer token with platform-admin access. The adapter validates the response and maps only organization identity and member counts into the Orbit dashboard. Proposal content is not fetched.

Configure the API URL and token in the server environment. Orbit Console supports one active Proposal Manager connection in this first slice.
