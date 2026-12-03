import "dotenv/config";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { existsSync } from "node:fs";
import { join } from "node:path";
import connectPgSimple from "connect-pg-simple";
import express, { type NextFunction, type Request, type Response } from "express";
import session from "express-session";
import { checkDatabase, prisma } from "./db.js";
import { ProposalManagerClient, ProposalManagerUnavailableError } from "./proposalManagerClient.js";

const app = express();
const port = Number(process.env.ORBIT_CONSOLE_PORT ?? "3401");
const sessionSecret = process.env.ORBIT_SESSION_SECRET;
const operatorEmail = process.env.ORBIT_ADMIN_EMAIL?.trim().toLowerCase();
const operatorPassword = process.env.ORBIT_ADMIN_PASSWORD;
const manager = new ProposalManagerClient();
const appRoot = process.cwd();
const distRoot = join(appRoot, "dist");

if (!sessionSecret || sessionSecret.length < 32) throw new Error("ORBIT_SESSION_SECRET must contain at least 32 characters.");

const PgSession = connectPgSimple(session);
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(express.json({ limit: "64kb" }));
app.use(session({
  store: new PgSession({ conString: process.env.DATABASE_URL, tableName: "orbit_console_session", createTableIfMissing: true }),
  secret: sessionSecret,
  name: "orbit_console.sid",
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 8 * 60 * 60 * 1000 },
}));

const loginAttempts = new Map<string, { count: number; resetAt: number }>();
function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}
function requireOperator(request: Request, response: Response, next: NextFunction) {
  if (!request.session.operatorEmail) {
    response.status(401).json({ ok: false, code: "AUTH_REQUIRED", message: "Sign in to Orbit Console." });
    return;
  }
  next();
}
async function audit(request: Request, action: string, targetType?: string, targetId?: string) {
  if (!request.session.operatorEmail) return;
  await prisma.consoleAuditEvent.create({
    data: {
      actorEmail: request.session.operatorEmail,
      action,
      targetType,
      targetId,
      requestId: request.header("x-request-id") ?? randomBytes(12).toString("hex"),
    },
  });
}

app.get("/api/health", async (_request, response) => {
  let database = "ready";
  try { await checkDatabase(); } catch { database = "unavailable"; }
  response.status(database === "ready" ? 200 : 503).json({
    ok: database === "ready",
    service: "orbit-console",
    database,
    proposalManagerConfigured: manager.configured,
  });
});

app.get("/api/session", (request, response) => {
  response.json({ authenticated: Boolean(request.session.operatorEmail), email: request.session.operatorEmail ?? null });
});

app.post("/api/session", async (request, response, next) => {
  try {
    if (!operatorEmail || !operatorPassword) {
      response.status(503).json({ ok: false, code: "LOGIN_NOT_CONFIGURED", message: "Set the Orbit Console operator credentials before signing in." });
      return;
    }
    const now = Date.now();
    const ip = request.ip;
    const current = loginAttempts.get(ip);
    if (current && current.resetAt > now && current.count >= 8) {
      response.status(429).json({ ok: false, code: "RATE_LIMITED", message: "Too many sign-in attempts. Try again in a few minutes." });
      return;
    }
    const email = typeof request.body?.email === "string" ? request.body.email.trim().toLowerCase() : "";
    const password = typeof request.body?.password === "string" ? request.body.password : "";
    const valid = safeEqual(email, operatorEmail) && safeEqual(password, operatorPassword);
    if (!valid) {
      const attempts = current && current.resetAt > now ? current : { count: 0, resetAt: now + 10 * 60 * 1000 };
      attempts.count += 1;
      loginAttempts.set(ip, attempts);
      response.status(401).json({ ok: false, code: "INVALID_CREDENTIALS", message: "Email or password is incorrect." });
      return;
    }
    loginAttempts.delete(ip);
    await new Promise<void>((resolve, reject) => request.session.regenerate((error) => error ? reject(error) : resolve()));
    request.session.operatorEmail = operatorEmail;
    await new Promise<void>((resolve, reject) => request.session.save((error) => error ? reject(error) : resolve()));
    await audit(request, "operator.sign_in");
    response.json({ authenticated: true, email: operatorEmail });
  } catch (error) { next(error); }
});

app.delete("/api/session", (request, response, next) => {
  request.session.destroy((error) => {
    if (error) { next(error); return; }
    response.clearCookie("orbit_console.sid", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" });
    response.status(204).end();
  });
});

app.get("/api/orbit/overview", requireOperator, async (_request, response) => {
  if (!manager.configured) {
    response.json({ connected: false, message: "Connect a Proposal Manager to load platform data.", organizations: [], metrics: null });
    return;
  }
  try {
    const organizations = await manager.listOrganizations();
    await audit(_request, "organizations.list", "ProposalManager");
    response.json({ connected: true, message: null, organizations, metrics: { organizations: organizations.length, members: organizations.reduce((sum, organization) => sum + organization.memberCount, 0) } });
  } catch (error) {
    await audit(_request, "organizations.list_failed", "ProposalManager");
    const message = error instanceof ProposalManagerUnavailableError ? error.message : "Could not load Proposal Manager data.";
    response.json({ connected: false, message, organizations: [], metrics: null });
  }
});

app.get("/api/orbit/account/:section", requireOperator, async (request, response, next) => {
  try {
    const section = request.params.section;
    if (section === "activity") {
      const items = await prisma.consoleAuditEvent.findMany({ orderBy: { createdAt: "desc" }, take: 50 });
      response.json({ available: true, items: items.map((item) => ({ id: item.id, action: item.action, actorEmail: item.actorEmail, targetType: item.targetType, createdAt: item.createdAt.toISOString() })) });
      return;
    }
    response.json({ available: false, message: "This account data will appear when the connected Proposal Manager exposes it through the platform API.", items: [] });
  } catch (error) { next(error); }
});

app.use(express.static(distRoot, { index: false }));
app.get(/.*/, (_request, response) => {
  const indexFile = join(distRoot, "index.html");
  if (!existsSync(indexFile)) {
    response.status(503).type("text/plain").send("Orbit Console web build is not available. Run the Orbit Console build first.");
    return;
  }
  response.sendFile(indexFile);
});

app.use((error: unknown, _request: Request, response: Response, _next: NextFunction) => {
  const requestId = randomBytes(8).toString("hex");
  console.error(JSON.stringify({ event: "orbit_console_api_error", requestId, error: error instanceof Error ? error.name : "Error" }));
  response.status(500).json({ ok: false, code: "INTERNAL_ERROR", message: "The request could not be completed.", requestId });
});

const server = app.listen(port, process.env.ORBIT_CONSOLE_HOST ?? "127.0.0.1", () => {
  console.info(JSON.stringify({ event: "orbit_console_started", port }));
});

async function shutdown() {
  server.close();
  await prisma.$disconnect();
}
process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
