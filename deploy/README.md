# Orbit Proposal deployment

Marketing and the compatibility product SPA share **one Node web process** (`server.mjs` on port **3300**). The compatibility API and MCP run from `app/` on **3301** and **3302** when `app/` is imported and built. Orbit Console runs separately on internal port **3401**, backed by its own PostgreSQL database, and is available through the main site at `/console`. See [STACK.md](../STACK.md).

The DNS A record for `orbit-proposals.unwhelm.net` should point to `204.12.245.235`.

On the VPS, after cloning this repository to `/home/administrator/node-sites/OrbitProposals`, run:

```bash
sudo bash /home/administrator/node-sites/OrbitProposals/deploy/install-orbit-proposals.sh
```

The script pulls the repo, starts **orbit-web** (and the compatibility API/MCP plus Orbit Console when built), installs the Nginx reverse-proxy block, reloads Nginx, and runs Certbot. Orbit Console requires `orbit-console/.env` with its PostgreSQL URL, operator login, session secret, and Proposal Manager connection settings.

After first clone, import the product tree on the build machine (`npm run import-app`), push, then on VPS run `bash scripts/deploy-vps.sh --migrate` once `app/` exists.
