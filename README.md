# Orbit Proposals

**Orbit Proposals** is the shared, multi-tenant hosted service for the Proposal Manager. This repository is being refocused around Orbit's marketing and signup experience, subscription billing, plan catalog copy, tenant provisioning, and platform administration.

## Product boundary

- Customers sign up through Orbit, including for a free account. Orbit provisions the organization and first administrator in the Proposal Manager and returns the customer's Proposal Manager URL.
- Orbit owns subscription/payment processing and a table-driven copy of the commercial plan catalog.
- The Proposal Manager owns proposal workflows, organization users/workspaces, its table-driven feature/limit definitions, and customer proposal payments.
- Orbit synchronizes plan assignments and authenticated lifecycle commands to the Proposal Manager.
- Enterprise customers receive a separate, branded Proposal Manager instance. Unwhelm is the first dedicated enterprise/dogfooding customer.
- The Proposal Manager is intended to move into its own canonical repository, separate from the Unwhelm company marketing site.

The existing app snapshot and single-process layout are transitional. Do not add new Proposal Manager features to a duplicate copy here. See [product and deployment architecture](docs/product-and-deployment-architecture.md) and [STACK.md](STACK.md).

## Quick start

Run npm start from the repository root to serve the Orbit marketing site at http://127.0.0.1:3300.

The console, subscription flow, plan synchronization, and Proposal Manager control API are being built as separate Orbit-owned pieces.

## Architecture and planning

- [Product and deployment architecture](docs/product-and-deployment-architecture.md) — boundaries, plans, identity, payment separation, and tenant lifecycle.
- [Phase 1 Orbit Console coding plan](docs/phase-1-orbit-console-coding-plan.md) — console scope, mockup mapping, sequence, and release gates.
- [Tenant platform implementation plan](docs/tenant-platform-implementation.md) — ownership, API boundary, and rollout.
- [Website claims gap analysis](docs/website-claims-gap-analysis.md) — customer-facing statements and implementation evidence.
- [STACK.md](STACK.md) — current processes, ports, and deployment transition.

## Related work

- [Plan sync and authenticated lifecycle commands — issue #12](https://github.com/edmund-landgraf/OrbitProposals/issues/12)
- [Managed identity and signup provisioning — issue #11](https://github.com/edmund-landgraf/OrbitProposals/issues/11)
- [Separate Proposal Manager from Unwhelm marketing — issue #10](https://github.com/edmund-landgraf/OrbitProposals/issues/10)
