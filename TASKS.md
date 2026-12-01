# Orbit Proposal follow-up tasks

## Repo split (in progress)

- [x] Marketing static site in this repo (Orbit brand)
- [x] `server.mjs` — one Node process for marketing + app `dist/`
- [x] `STACK.md` — marketing vs app vs UnwhelmNet20
- [ ] Run `npm run import-app` (from machine with UnwhelmNet20 cloned) and commit or CI-sync `app/` on VPS
- [ ] Rebrand imported `app/src` from Unwhelm → Orbit (`PUBLIC_SITE_ORIGIN`, MCP URLs, `App.tsx`)
- [ ] VPS: `pm2` `orbit-api` / `orbit-mcp` with env pointed at Orbit DB (separate from unwhelm.net production DB until ready)
- [ ] Implement multi-tenant harness per `app/MULTI_USER_PLAN.md` after import

## Marketing

- [x] Deploy path on `orbit-proposals.unwhelm.net` (nginx → Node :3300)
- [ ] Wire contact / access form to `/request-access` or real intake API
- [ ] Replace static tool catalog with live inventory (`/tools` → app or synced `tools-data.js`)
- [ ] Destination-neutral delivery story (PandaDoc, DocuSign, PDF, API handoff)

## UnwhelmNet20

- [ ] Treat `UnwhelmNet20/orbit-proposals/` as leftover extract; product changes land only in **this** repo’s `app/`
- [ ] Deploy the same multi-tenant `app/` on Unwhelm’s stack with one org (own DB); no second codebase
- [ ] Keep unwhelm.net root as consulting; SaaS CTAs can point at orbit-proposals.unwhelm.net