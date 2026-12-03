/** PM2 — Orbit Proposals on orbit-proposals.unwhelm.net (ports 3300–3302). */
module.exports = {
  apps: [
    {
      name: "orbit-web",
      cwd: __dirname,
      script: "server.mjs",
      env: {
        PORT: "3300",
        HOST: "127.0.0.1",
      },
    },
    {
      name: "orbit-api",
      cwd: __dirname + "/app",
      script: "dist-api/server/index.js",
      env: {
        PORT: "3301",
        HOST: "127.0.0.1",
      },
    },
    {
      name: "orbit-mcp",
      cwd: __dirname + "/app/unwh-mcp",
      script: "dist/unwh-mcp/src/http.js",
      env: {
        UNWH_MCP_PORT: "3302",
        HOST: "127.0.0.1",
      },
    },
    {
      name: "orbit-console",
      cwd: __dirname + "/orbit-console",
      script: "dist-server/server/index.js",
      env: {
        ORBIT_CONSOLE_PORT: "3401",
        ORBIT_CONSOLE_HOST: "127.0.0.1",
      },
    },
  ],
};