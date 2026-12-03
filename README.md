# Orbit Proposals

**Orbit Proposal** is the multi-tenant product (in progress). This repository combines:

1. **Marketing** — static pages under `marketing/` (Orbit brand).
2. **App** — the Unwhelm proposal manager, imported from [UnwhelmNet20/orbit-proposals](https://github.com/edmund-landgraf/UnwhelmNet20/tree/main/orbit-proposals).

Both are served by **one Node web process** (`server.mjs`). The API and MCP servers are separate processes from `app/`, same pattern as unwhelm.net.

Read **[STACK.md](STACK.md)** for architecture, ports, and migration steps.

## Orbit Console

The platform operator UI/API lives in `orbit-console/`. It uses React, Express, Prisma, and PostgreSQL, and reads organization data from one server-configured Proposal Manager API. It adds no MCP server. See [orbit-console/README.md](orbit-console/README.md) for local setup. The root web server exposes the built UI at `/console` and forwards `/console-api/*` to the API on port 3401; Vite development uses port 3400.

## Quick start (marketing only)

```bash
npm start
# http://127.0.0.1:3300
```

## Full stack locally

```bash
npm run import-app
cd app && cp .env.example .env && npm install && npm run build:all && cd ..
npm start
# Terminal 2: cd app && npm run dev:api
# Terminal 3: cd app && npm run dev
```

Production deploy: `deploy/README.md` and `scripts/deploy-vps.sh`.

## Planning docs

- **[/docs](/docs)** — multi-tenant work groups (HTML). Raw: [/docs/orbit_multi_tenant.md](/docs/orbit_multi_tenant.md)
- `app/MULTI_USER_PLAN.md` — current-code inventory and phases