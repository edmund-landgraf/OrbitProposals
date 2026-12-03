/**
 * Orbit Proposals — one Node process for marketing (static) + product app (Vite dist).
 * Marketing lives in ./marketing. After `scripts/import-app-from-unwhelm`, the app is ./app with dist/ from build:all.
 */
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer, request as proxyRequest } from "node:http";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const marketingRoot = join(repoRoot, "marketing");
const appDistRoot = join(repoRoot, "app", "dist");
const appSharedDir = join(repoRoot, "app", "shared");
const port = Number(process.env.PORT ?? 3300);
const host = process.env.HOST ?? "127.0.0.1";

const marketingPages = new Map([
  ["/", "index.html"],
  ["/index.html", "index.html"],
  ["/offer", "offer.html"],
  ["/offer.html", "offer.html"],
  ["/how-it-works", "how-it-works.html"],
  ["/how-it-works.html", "how-it-works.html"],
  ["/architecture", "architecture.html"],
  ["/architecture.html", "architecture.html"],
  ["/positioning", "positioning.html"],
  ["/positioning.html", "positioning.html"],
  ["/compare", "compare.html"],
  ["/compare.html", "compare.html"],
  ["/cost-analysis", "cost-analysis.html"],
  ["/cost-analysis.html", "cost-analysis.html"],
  ["/pricing", "pricing.html"],
  ["/pricing.html", "pricing.html"],
  ["/where-we-fit", "where-we-fit.html"],
  ["/where-we-fit.html", "where-we-fit.html"],
  ["/market-map", "market-map.html"],
  ["/market-map.html", "market-map.html"],
  ["/proposal-scatter", "proposal-scatter.html"],
  ["/proposal-scatter.html", "proposal-scatter.html"],
  ["/platform", "platform.html"],
  ["/platform.html", "platform.html"],
  ["/use-cases", "use-cases.html"],
  ["/use-cases.html", "use-cases.html"],
  ["/white-paper", "white-paper.html"],
  ["/white-paper.html", "white-paper.html"],
  ["/tools", "tools.html"],
  ["/tools.html", "tools.html"],
  ["/security", "security.html"],
  ["/security.html", "security.html"],
  ["/guardrails", "guardrails.html"],
  ["/guardrails.html", "guardrails.html"],
  ["/workflow", "workflow.html"],
  ["/workflow.html", "workflow.html"],
  ["/product", "product.html"],
  ["/product.html", "product.html"],
  ["/docs", "docs.html"],
  ["/docs.html", "docs.html"],
  ["/docs/orbit-multi-tenant", "docs.html"],
  ["/signup", "signup.html"],
  ["/signup.html", "signup.html"],
  ["/contact", "contact.html"],
  ["/contact.html", "contact.html"],
]);

const marketingAssets = new Map([
  ["/styles.css", "styles.css"],
  ["/script.js", "script.js"],
  ["/tools-data.js", "tools-data.js"],
  ["/scatter-logo-data.js", "scatter-logo-data.js"],
]);

const seoFiles = new Map([
  ["/robots.txt", "robots.txt"],
  ["/sitemap.xml", "sitemap.xml"],
]);

const clientOnlyRoutes = new Set(["/admin", "/portal", "/mcp/explained-b"]);
let appRoutes = loadAppRoutes();

function loadAppRoutes() {
  const routes = new Set();
  const routesFile = join(appSharedDir, "routes.json");
  if (!existsSync(routesFile)) return routes;
  try {
    const list = JSON.parse(readFileSync(routesFile, "utf8"));
    for (const [path] of list) routes.add(path);
  } catch {
    /* app not imported yet */
  }
  return routes;
}

function hasAppBuild() {
  return existsSync(join(appDistRoot, "index.html"));
}

function isAppRoute(pathname) {
  if (clientOnlyRoutes.has(pathname)) return true;
  if (appRoutes.has(pathname)) return true;
  const prefixes = ["/try", "/mcp", "/connect", "/insights", "/demo", "/request-access", "/claude", "/chatgpt", "/cursor", "/vscode", "/windsurf", "/gemini-cli", "/codex", "/proposal-architecture"];
  return prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

const mimeTypes = new Map([
  [".html", "text/html; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".svg", "image/svg+xml"],
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".webp", "image/webp"],
  [".pdf", "application/pdf"],
  [".md", "text/markdown; charset=utf-8"],
  [".txt", "text/plain; charset=utf-8"],
  [".xml", "application/xml; charset=utf-8"],
]);

const docsFilePattern = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

function docsFile(name) {
  if (!name || !docsFilePattern.test(name) || name.includes("..")) return null;
  for (const dir of [join(marketingRoot, "docs"), join(appDistRoot, "docs"), join(repoRoot, "app", "public", "docs")]) {
    const file = resolve(dir, name);
    if (file.startsWith(dir) && existsSync(file) && statSync(file).isFile()) return file;
  }
  return null;
}

const securityHeaders = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
};

function sendFile(file, response, headers, statusCode = 200) {
  const extension = extname(file);
  response.writeHead(statusCode, {
    ...headers,
    ...securityHeaders,
    "Content-Type": mimeTypes.get(extension) ?? "application/octet-stream",
  });
  createReadStream(file).pipe(response);
}

function marketingFile(relativeName) {
  const file = resolve(marketingRoot, relativeName);
  if (!file.startsWith(marketingRoot) || !existsSync(file) || !statSync(file).isFile()) return null;
  return file;
}

function appFile(urlPath) {
  const decoded = decodeURIComponent(urlPath.split("?")[0] ?? "/");
  const safe = normalize(decoded).replace(/^(\.\.[/\\])+/, "");
  const candidate = join(appDistRoot, safe);
  if (candidate.startsWith(appDistRoot) && existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  const indexAt = join(appDistRoot, safe === "/" ? "index.html" : join(safe, "index.html"));
  if (indexAt.startsWith(appDistRoot) && existsSync(indexAt)) return indexAt;
  return join(appDistRoot, "index.html");
}

export function handleRequest(request, response) {
  const rawPath = request.url?.split("?")[0] ?? "/";
  if (rawPath === "/console" || rawPath.startsWith("/console/") || rawPath === "/console-api" || rawPath.startsWith("/console-api/")) {
    proxyOrbitConsole(request, response, rawPath);
    return;
  }

  if (!request.url || (request.method !== "GET" && request.method !== "HEAD")) {
    response.writeHead(request.method === "GET" || request.method === "HEAD" ? 400 : 405);
    response.end();
    return;
  }

  const pathname = request.url.split("?")[0];
  const docsPath = pathname.replace(/^\/docs%2f/i, "/docs/");
  if (docsPath === "/docs" || docsPath === "/docs/" || docsPath === "/docs/orbit-multi-tenant") {
    const file = marketingFile("docs.html");
    if (file) {
      sendFile(file, response, { "Cache-Control": "no-cache" });
      return;
    }
  }
  if (pathname === "/docs" || pathname.startsWith("/docs/") || /^\/docs%2f/i.test(pathname)) {
    const raw = pathname.replace(/^\/docs%2f/i, "/docs/");
    let name = "";
    try {
      name = decodeURIComponent(raw.slice("/docs/".length));
    } catch {
      name = "";
    }
    const file = docsFile(name);
    if (!file) {
      response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8", ...securityHeaders });
      response.end("Not found");
      return;
    }
    sendFile(file, response, { "Cache-Control": "public, max-age=3600" });
    return;
  }
  const normalized = pathname.replace(/\/+$/, "") || "/";

  const seoFile = seoFiles.get(normalized);
  if (seoFile) {
    const file = marketingFile(seoFile);
    if (file) {
      sendFile(file, response, { "Cache-Control": "public, max-age=3600" });
      return;
    }
  }

  const asset = marketingAssets.get(normalized);
  if (asset) {
    const file = marketingFile(asset);
    if (file) {
      sendFile(file, response, { "Cache-Control": "public, max-age=86400" });
      return;
    }
  }

  if (normalized.startsWith("/assets/")) {
    const file = marketingFile(normalized.replace(/^\//, ""));
    if (file) {
      sendFile(file, response, { "Cache-Control": "public, max-age=86400" });
      return;
    }
  }

  const page = marketingPages.get(normalized);
  if (page) {
    const file = marketingFile(page);
    if (file) {
      sendFile(file, response, { "Cache-Control": "no-cache" });
      return;
    }
  }

  if (hasAppBuild() && isAppRoute(normalized)) {
    const shell = clientOnlyRoutes.has(normalized)
      ? join(appDistRoot, "index.html")
      : appFile(pathname);
    if (existsSync(shell)) {
      sendFile(shell, response, {
        "Cache-Control": normalized.startsWith("/admin") || normalized.startsWith("/portal") ? "no-cache" : "public, max-age=300",
        ...(clientOnlyRoutes.has(normalized) ? { "X-Robots-Tag": "noindex, nofollow" } : {}),
      });
      return;
    }
  }

  response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8", ...securityHeaders });
  response.end(hasAppBuild() ? "Not found" : "Not found (app dist missing — run npm run import-app && npm run build:all)");
}

function proxyOrbitConsole(request, response, pathname) {
  const queryAt = request.url.indexOf("?");
  const query = queryAt >= 0 ? request.url.slice(queryAt) : "";
  let targetPath;
  if (pathname === "/console") targetPath = "/";
  else if (pathname.startsWith("/console/")) targetPath = pathname.slice("/console".length);
  else if (pathname === "/console-api") targetPath = "/api";
  else targetPath = `/api${pathname.slice("/console-api".length)}`;

  const headers = { ...request.headers, host: "127.0.0.1:3401" };
  delete headers.connection;
  const upstream = proxyRequest({
    hostname: "127.0.0.1",
    port: 3401,
    method: request.method,
    path: `${targetPath}${query}`,
    headers,
  }, (upstreamResponse) => {
    response.writeHead(upstreamResponse.statusCode ?? 502, { ...upstreamResponse.headers, ...securityHeaders });
    upstreamResponse.pipe(response);
  });
  upstream.on("error", () => {
    if (response.headersSent) { response.destroy(); return; }
    response.writeHead(503, { "Content-Type": "text/plain; charset=utf-8", ...securityHeaders });
    response.end("Orbit Console is starting or unavailable.");
  });
  request.pipe(upstream);
}


if (process.env.ORBIT_SERVER_NO_LISTEN !== "1") {
  createServer(handleRequest).listen(port, host, () => {
    console.log(`Orbit Proposals web listening on http://${host}:${port} (marketing=yes, app=${hasAppBuild() ? "yes" : "pending"})`);
  });
}