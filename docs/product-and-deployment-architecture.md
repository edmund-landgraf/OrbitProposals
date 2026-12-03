# Orbit and Proposal Manager architecture

## Product boundary

**Orbit Proposals** is the shared, multi-tenant service and its customer front door. This repository owns Orbit marketing, signup, account/billing pages, the Orbit plan catalog copy, subscription payments, and coordination of tenant lifecycle and plan assignment.

The **Proposal Manager** is the application Orbit provisions for customers. It owns proposal workflows, users and organization membership, workspaces, customer proposal payments, and enforcement of the assigned plan. Its canonical source is intended to live in a standalone product repository, separate from Unwhelm's company marketing front end.

Orbit is the only shared multi-tenant commercial service. Enterprise customers receive a dedicated, branded Proposal Manager instance, managed by Unwhelm by default or self-hosted by agreement. Unwhelm is the first dedicated enterprise/dogfooding customer: one organization, unlimited users, and effectively unlimited features and quotas under its enterprise plan. The standalone Proposal Manager product name remains open; Orbit names the shared service, not the underlying software.

## Orbit signup and identity

Orbit is the signup and provisioning front door, including for the free plan. A customer does not create their own Proposal Manager account first. They sign up through Orbit, choose an identity provider, and Orbit provisions their Proposal Manager space. The initial setup creates the organization, assigns a plan, creates the first admin, and creates a default workspace if that remains the product decision. Orbit returns the customer to the assigned Proposal Manager URL.

Use a managed identity service rather than building a custom login relay. It brokers upstream providers such as Google, Microsoft, and Apple, with additional providers added as needed, and exposes the standard OpenID Connect (OIDC) protocol to Orbit and the Proposal Manager. The Proposal Manager's sign-in redirects to the same identity service; the broker session should avoid repeating the upstream sign-in. The Proposal Manager validates the OIDC response and establishes its own application session.

The upstream provider token is not patched or forwarded as a Proposal Manager token. Provider client secrets and refresh tokens are not copied to the Proposal Manager for sign-in. OAuth/API grants needed for a specific Proposal Manager integration are separate from login. See [OpenID Connect Core](https://openid.net/specs/openid-connect-core-1_0.html), [Google OIDC](https://developers.google.com/identity/openid-connect/openid-connect), [Amazon Cognito social provider federation](https://docs.aws.amazon.com/cognito/latest/developerguide/cognito-user-pools-social-idp.html), and [Auth0 identity providers](https://auth0.com/docs/authenticate/identity-providers). These vendor docs illustrate the standard pattern; the identity-service vendor is not selected yet.

## Table-driven plans and synchronization

Plans are infrequently changed and should be table-driven in the participating systems. Orbit keeps a local copy for subscription products, prices, public descriptions, and included offers. The Proposal Manager keeps the plan definitions it needs to enforce features and numerical limits. Marketing and AMBA may also display plan information.

Use one stable, shared `plan_key` across these tables (for example, `free`, `team`, `studio`, `enterprise`). Define ownership for each field and a controlled, versioned synchronization/reconciliation process so marketing, Orbit, AMBA, and the Proposal Manager do not drift. Orbit may own prices and commercial wording; the Proposal Manager owns how its assigned plan key maps to local feature/limit enforcement. The Proposal Manager receives the assigned plan key, not subscription prices or payment records.

The shared plan key is an identifier, not a secret. Keep service credentials separate from plan rows and databases.

## Authenticated Orbit-to-Proposal-Manager control path

Orbit should use an authenticated service API to request platform actions. This applies even when the services start on the same host, so the boundary continues to work when the Proposal Manager is moved to another VPS or dedicated instance. A shared secret may be used for request signing, stored outside the application database and rotated; HMAC signing with timestamps/nonces and idempotency, or mutual TLS, are standard options to evaluate. Do not place a shared secret in a plan table or expose it in the browser.

Orbit-owned lifecycle actions include:

- Provision an organization, initial admin, default workspace (if selected), and initial plan assignment.
- Change the assigned plan after signup, payment, upgrade/downgrade, or enterprise arrangement.
- Pause/resume the account or service so the Proposal Manager stops accepting new proposals while preserving recoverable data.
- Deprovision/delete an organization or workspace when an account closes, following the agreed confirmation, export, retention, and recovery policy.
- Read operation status and reconcile/retry safely.

The Proposal Manager enforces plan limits locally and owns its users and workspaces. A customer should not be able to delete the entire service from inside the Proposal Manager. Cancellation/deletion starts in Orbit and is executed through the authorized control path. The Proposal Manager can clearly expose an operational state such as “not accepting proposals” or “paused”; decide whether customers can pause intake there or whether all pauses are initiated in Orbit. Distinguish a proposal-intake pause from a billing/admin suspension.

The service credential is separate from the shared `plan_key`. Requests should be authorized per action, target instance and organization, protected from replay, idempotent, auditable, and recoverable after partial failure.

## Separate payment concerns

Orbit handles the customer's subscription payments for the hosted Proposal Manager service. A tenant's Stripe configuration for collecting payments from its own proposal clients belongs to that tenant's Proposal Manager. Keep those accounts, credentials, webhooks, and data separate. Details remain tracked in [Orbit issue #9](https://github.com/edmund-landgraf/OrbitProposals/issues/9).

## Repository and rollout boundaries

- **This Orbit repository:** Orbit marketing and signup, subscription billing, local commercial plan table, tenant lifecycle orchestration, and the platform console.
- **Proposal Manager repository:** proposal product, users/orgs/workspaces, local plan catalog and enforcement, proposal-payment integration, OIDC client, and the authenticated management API.
- **Unwhelm company site:** Unwhelm marketing and company pages, independently deployable from the Proposal Manager.
- **AMBA and other surfaces:** display their relevant plan information using the shared stable plan identifiers and the agreed sync/source-of-truth rules.

Roll out the shared Orbit service and dedicated enterprise deployments separately. Use Unwhelm's dedicated deployment to dogfood enterprise branding, one-org behavior, unlimited users, and the unlimited plan. Track the work in [Orbit issue #10](https://github.com/edmund-landgraf/OrbitProposals/issues/10), [Orbit issue #11](https://github.com/edmund-landgraf/OrbitProposals/issues/11), [Orbit issue #12](https://github.com/edmund-landgraf/OrbitProposals/issues/12), [Unwhelm issue #136](https://github.com/edmund-landgraf/UnwhelmNet20/issues/136), and [Unwhelm issue #137](https://github.com/edmund-landgraf/UnwhelmNet20/issues/137).
