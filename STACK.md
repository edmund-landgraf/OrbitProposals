# Orbit Proposals — marketing + app on one host

## Repositories

| Repo | Role |
|------|------|
| [UnwhelmNet20](https://github.com/edmund-landgraf/UnwhelmNet20) | Consulting site at **unwhelm.net** (repo root). Product extract lives in `orbit-proposals/` until it lives only here. |
| [OrbitProposals](https://github.com/edmund-landgraf/OrbitProposals) | **Orbit** brand (marketing) + the proposal product app, aimed at **orbit-proposals.unwhelm.net** (later a dedicated domain). |

Multi-tenant signup and org isolation are planned (not implemented). Outline: `/docs` (HTML) and `/docs/orbit_multi_tenant.md`. Detail: `app/MULTI_USER_PLAN.md`.

**CI/CD:** VPS scripts only (`scripts/deploy-vps.sh`, `deploy/install-orbit-proposals.sh`). No GitHub Actions — do not add `.github/workflows` (saves Actions minutes).

## One Node process (web)

```
nginx :443  orbit-proposals.unwhelm.net
    |
    +-- /api, /.well-known  -->  orbit-api :3301  (PM2, from app/)
    +-- (optional) mcp host -->  orbit-mcp :3302
    +-- everything else     -->  orbit-web :3300  (this repo’s server.mjs)
            |
            +-- marketing/*.html   product pages (Orbit brand)
            +-- app/dist/*         Vite SPA (/try, /portal, /mcp/..., …)
```

`server.mjs` serves **marketing first**, then falls through to **app routes** when `app/dist` exists after `npm run build:all` in `app/`.

## Layout

```text
OrbitProposals/
  marketing/          Static Orbit marketing (moved from repo root)
  app/                Copy of UnwhelmNet20/orbit-proposals (import script — not committed empty)
  server.mjs          Combined static + SPA shell
  deploy/             nginx + VPS install
  scripts/
    import-app-from-unwhelm.ps1
    deploy-vps.sh
```

## Bring the app over from UnwhelmNet20

On a machine that has both repos:

```powershell
cd d:\repos\OrbitProposals
npm run import-app
cd app
cp .env.example .env   # DATABASE_URL, UNWH_SESSION_SECRET, public URLs for Orbit host
npm install
npm run build:all
cd ..
npm start              # marketing + app on :3300
```

API and MCP still run as **separate PM2 processes** from `app/` (same as unwhelm.net), with nginx path routing.

## Rebrand work (after import)

The imported `app/src` bundle still says **Unwhelm** in places (`App.tsx`, MCP URLs, emails). Marketing already says **Orbit Proposal**. Track rebrand in app only; unwhelm.net root stays the consulting house.

Suggested app entry links from marketing:

- **Start / sign up** → `/request-access`
- **Try the agent** → `/try`
- **Sign in** → `/portal`

## UnwhelmNet20 follow-up

1. Stop growing `UnwhelmNet20/orbit-proposals/` once this `app/` is the canonical product tree.
2. Unwhelm’s proposal stack is the **same** multi-tenant app, own DB, **one** org. Do not keep a single-tenant fork. See `/docs/orbit_multi_tenant.md`.
3. Keep unwhelm.net root as consulting; product CTAs can point at orbit-proposals.unwhelm.net for the SaaS, and at Unwhelm’s own portal for the practice.