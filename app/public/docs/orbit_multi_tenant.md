# Orbit multi-tenant modifications

Status: plan only. Orbit stays Prisma, Postgres, and the existing magic-link / MCP OAuth stack.

**One product codebase. Two independent stacks.** Unwhelm does not keep a single-tenant fork. After Groups 1–2, Unwhelm.net’s proposal API/MCP is the same Orbit app, deployed on Unwhelm’s own Postgres, with **one** `organizationId`. Orbit SaaS is the same bits with many orgs. Sync is deploy the same `app/`, not maintain two trees.

N=1 on a multi-tenant design is cheap: every query already has `organizationId`, the org switcher never appears, MCP tokens always carry that one org. Do not add a “single-tenant mode” flag. Optionally **turn off** public signup, try-me, and org-create on the Unwhelm deploy so that box cannot grow a second customer by accident.

That same shape is **self-host** later: a customer runs the app (or a packaged executable / compose file) against their Postgres, usually one org. Unwhelm is the first such install. Self-host is a **license and artifact** problem, not a second codebase. This product is **not** fully open source: keep the git remote private (or source-available under a commercial license). An installer can ship without publishing the tree.

Related: `MULTI_USER_PLAN.md` (detailed current-code inventory).

## Unwhelm vs Orbit

| | Unwhelm deploy | Orbit deploy |
|---|---|---|
| Code | This `app/` | Same `app/` |
| Database | Unwhelm’s Postgres | Separate Orbit Postgres |
| Orgs | One customer org (plus sandbox if try-me is on) | Many customer orgs |
| Staff | Staff of that org | Staff of the caller’s org |
| Signup | Off or invite-only into that org | New customer org + membership |
| MCP | `mcp.unwhelm.net` (or current resource) | Orbit MCP host |
| Catalog / SignWell | That org’s rows / keys | Per-org copy / keys |

Work in this order. Each group is shippable. Unwhelm’s existing org should look the same until a cutover.

## Group 0 — Lock the leaks (tests only)

Write two-org tests against the current `app/` API (`UNWH_DB_TEST=1`). Do not fix behavior in the same change. Record what fails:

- List vs get for proposals, chats, invoices, library, follow-up, traces, audit
- Staff of org A seeing org B (`canSee` in proposal manager / review / chat)
- Query or body `organizationId` stealing another tenant (`billingProjects` is a known hole)
- Sandbox token reading a customer proposal

This file is the checklist. Unwhelm keeps running as today.

## Group 1 — One tenant context (the architecture flip)

**Unwhelm today:** the session stores an org, but many routes ignore it and take the first membership. Staff/admin skip the org filter. MCP tokens do not store org.

**Orbit needs:**

1. **`TenantContext`** on every data route: `userId`, `organizationId`, membership role, platform-admin flag, scopes.
2. **Cookie:** use `session.organizationId` plus that membership. Several orgs and none selected → `ORG_REQUIRED`. Never `findFirst`.
3. **Bearer:** persist `organizationId` on `McpToken` at consent and on refresh. Org lives on the **token**, not on a tool argument (a model must not pick a tenant).
4. **Backfill:** on the Unwhelm database, attach existing proposals and tokens to **that one** customer org; make `Proposal.organizationId` required. Orbit’s empty (or separately seeded) database is a second deploy, not a second schema.
5. **`canSee`:** staff means staff **of this org**. `chatProposalRead` must use the real membership role, not hardcoded `"client"`.
6. Lists that dump the table (follow-up, chat sessions, traces, MCP clients, operation log) always filter by org.
7. Move OAuth authorization codes from the in-memory `Map` into Postgres (survives restart; needed before a second API process).

**Exit:** two-org suite passes; scripted Unwhelm proposal still works; existing MCP clients reconnect once so tokens gain an org.

## Group 2 — Signup, roles, and not everyone in Unwhelm’s org

**Unwhelm today:** approved access requests all join `UNWH_TRIAL_ORG_ID`. `User.isAdmin` is global. Roles are `prospect | client | staff`. No org switcher.

**Orbit needs:**

- First real signup creates **their** organization (or a reviewer picks one), not the Unwhelm/trial bucket.
- `OrganizationInvite` (join the workspace) vs existing `ProposalGuestInvite` (one proposal).
- Tenant roles: `owner` / `admin` / `member` / `client` / `guest`. Keep storing `staff` until every check is updated, then map `staff` → `member`. **Never** give customers `User.isAdmin`.
- Portal org switcher (`POST /auth/organization`). MCP: one token = one org; second org = second consent.
- Consent screen shows **org name**.
- Session payload lists memberships.

**Exit:** one email, two orgs, two tokens, two disjoint proposal lists. Invite does not set platform admin.

## Group 3 — Shared Unwhelm config vs per-tenant data

**Unwhelm today:** one catalog, one template library, one guidance playbook, global `stableKey` on library items, one audit hash chain, one contact-preference row per user.

**Orbit needs:**

- Platform catalog/templates as **defaults**.
- On org create: **copy** catalog (structure; decide separately whether to copy Unwhelm dollar amounts).
- Tenant cannot hit catalog/template **edit** unless they own their copy (`catalog:write`).
- Library unique on `(organizationId, stableKey)`. No `organizationId: null` “visible to everyone.”
- Contact prefs unique on `(userId, organizationId)`.
- Audit hash chain **per org**.

**Exit:** changing org A’s price floor does not change org B’s create-proposal validation.

## Group 4 — Sandbox, e-sign, and a plan hook (not Stripe yet)

**Unwhelm today:** try-me already creates a throwaway org; SignWell is one env key for the whole process; invoicing is “Unwhelm bills a client,” not “Orbit bills a tenant.”

**Orbit needs:**

- `Organization.kind`: `customer | sandbox | platform`. Try-me sets `sandbox`. Purge **only** sandbox (so a bug cannot delete Unwhelm).
- Prefer **one sandbox org per visitor**, not a shared trial org where strangers see each other’s drafts.
- Sandbox cannot live e-sign or charge invoices.
- `EsignAccount` per customer org (encrypted key). Unwhelm keeps `SIGNWELL_API_KEY` until that org has a row.
- `OrganizationPlan` (`planCode`, seat limit) as a **hook**. Seat check can warn first. Stripe is later. Tenant invoicing of *their* clients stays inside the org.

## Group 5 — Front end (after the API actually filters)

- Org switcher on portal / signed-in pages.
- Org settings for owners (members, invites, plan, SignWell connected or not). `admin.tsx` stays **Orbit operators**, not tenant admin.
- Hide template editor unless the tenant may edit catalog.
- Connect/MCP copy: grant is for the **selected** org; same MCP URL; another org needs another connection.
- Marketing `/request-access` creates a pending org (or request), not Unwhelm membership.

## Group 6 — Two deploys, one tree

- **Canonical product code** lives in OrbitProposals `app/`. Stop growing `UnwhelmNet20/orbit-proposals/` once this tree is the source.
- Unwhelm.net keeps the **consulting site**. Its proposal API, MCP, and portal are this same `app/`, own pm2, own `DATABASE_URL`, own `MCP_RESOURCE` (`https://mcp.unwhelm.net/mcp` until you change it).
- Orbit host (`orbit-proposals.unwhelm.net` or a domain) is a second process set and a second database. Branding and public URLs are env, not a fork.
- Unwhelm’s live data stays on Unwhelm’s DB (one org after backfill). Do not merge Unwhelm rows into the Orbit SaaS database unless you later choose to be a tenant of your own product.
- Ship Groups 1–2, then point Unwhelm’s pm2 at this build. Product changes land here once; both stacks pick them up on deploy.
- A later self-host SKU is this deploy story with docs, env template, and maybe a binary or compose file. Do not build that until SaaS and the Unwhelm instance run the same `app/`. Do not open-source the repo to enable self-host.

## Deliberately skip

- Schema-per-tenant or database-per-tenant
- RLS until application `where` clauses are proven
- Moving attachment `bytea` to object storage in the same project
- Letting an MCP tool take `organizationId` from the model
- Fully open-sourcing the product; self-host does not require a public repo

## Open product calls

Still in `MULTI_USER_PLAN.md` section 7. Settled: Unwhelm keeps its own database and runs this codebase with one org (not a second product tree). Remaining:

1. Are a tenant’s customers members of the **seller** org (today’s model)?
2. Do new orgs copy Unwhelm prices or empty amounts?
3. Does each customer bring their own SignWell key, or does Orbit send envelopes on their behalf?
