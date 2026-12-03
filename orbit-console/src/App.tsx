import { useEffect, useState, type FormEvent } from "react";
import {
  Activity, ArrowUpRight, Building2, CircleDollarSign, Gauge, LayoutDashboard,
  LogOut, RefreshCw, ShieldCheck, Users,
} from "lucide-react";

type Organization = { id: string; name: string; slug: string | null; createdAt: string | null; memberCount: number };
type Session = { authenticated: boolean; email: string | null };
type Overview = {
  connected: boolean;
  message: string | null;
  organizations: Organization[];
  metrics: { organizations: number; members: number } | null;
};
type Section = "overview" | "organizations" | "billing" | "usage" | "activity" | "team";
const apiBase = import.meta.env.DEV ? "/api" : "/console-api";

const navigation: { id: Section; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "organizations", label: "Organizations", icon: Building2 },
  { id: "billing", label: "Billing & plan", icon: CircleDollarSign },
  { id: "usage", label: "Usage & health", icon: Gauge },
  { id: "activity", label: "Activity", icon: Activity },
  { id: "team", label: "Team", icon: Users },
];

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${apiBase}${path.replace(/^\/api/, "")}`, {
    credentials: "same-origin",
    ...init,
    headers: { "content-type": "application/json", ...init?.headers },
  });
  const body = response.status === 204 ? null : await response.json();
  if (!response.ok) throw new Error(body?.message ?? "Request failed.");
  return body as T;
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [section, setSection] = useState<Section>("overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  async function loadSession() {
    try { setSession(await api<Session>("/api/session")); }
    catch { setSession({ authenticated: false, email: null }); }
    finally { setLoading(false); }
  }

  async function loadOverview() {
    setRefreshing(true);
    setError("");
    try { setOverview(await api<Overview>("/api/orbit/overview")); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not load the dashboard."); }
    finally { setRefreshing(false); }
  }

  useEffect(() => { void loadSession(); }, []);
  useEffect(() => {
    if (session?.authenticated) void loadOverview();
  }, [session?.authenticated]);

  async function signOut() {
    await api<void>("/api/session", { method: "DELETE" });
    setSession({ authenticated: false, email: null });
    setOverview(null);
  }

  if (loading) return <div className="center-state">Opening Orbit Console.</div>;
  if (!session?.authenticated) return <Login onSignedIn={setSession} />;

  return (
    <div className="shell">
      <aside className="sidebar">
        <a className="brand" href="#overview" onClick={() => setSection("overview")}>
          <span className="brand-mark">O</span><span>orbit<span className="brand-light">proposal</span></span>
        </a>
        <div className="sidebar-label">PLATFORM</div>
        <nav aria-label="Platform navigation">
          {navigation.map(({ id, label, icon: Icon }) => (
            <button key={id} className={`nav-item ${section === id ? "active" : ""}`} onClick={() => setSection(id)}>
              <Icon size={17} strokeWidth={1.8} /><span>{label}</span>
              {id === "overview" && <span className="nav-dot" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="operator-card"><span className="operator-avatar">{session.email?.slice(0, 1).toUpperCase()}</span><span className="operator-copy"><b>{session.email}</b><small>Platform operator</small></span></div>
          <button className="logout" onClick={() => void signOut()}><LogOut size={16} /> Sign out</button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar"><div className="crumb"><span>Orbit control plane</span><span className="slash">/</span><b>{navigation.find((item) => item.id === section)?.label}</b></div><div className="topbar-right"><span className="environment"><i /> PLATFORM ADMIN</span><button className="icon-button" aria-label="Refresh" onClick={() => void loadOverview()} disabled={refreshing}><RefreshCw size={16} className={refreshing ? "spin" : ""} /></button></div></header>

        <div className="content">
          {error && <div className="alert error">{error}</div>}
          {section === "overview" && <OverviewPage overview={overview} refreshing={refreshing} onRefresh={() => void loadOverview()} onOpenOrganizations={() => setSection("organizations")} />}
          {section === "organizations" && <OrganizationsPage overview={overview} onRefresh={() => void loadOverview()} refreshing={refreshing} />}
          {section === "billing" && <EmptySection title="Billing & plan" description="Plan assignment and billing history will appear here when the connected Proposal Manager exposes them through its platform API." icon={CircleDollarSign} />}
          {section === "usage" && <EmptySection title="Usage & health" description="Organization activity and service health will appear here when the connected Proposal Manager provides those metrics." icon={Gauge} />}
          {section === "activity" && <ActivitySection />}
          {section === "team" && <EmptySection title="Team" description="Platform operator accounts are managed separately from customer organization memberships." icon={Users} />}
          <footer className="footer"><span>Orbit Console</span><span>Proposal Manager is the source of tenant product data.</span></footer>
        </div>
      </main>
    </div>
  );
}

function Login({ onSignedIn }: { onSignedIn: (session: Session) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault(); setError(""); setBusy(true);
    try { onSignedIn(await api<Session>("/api/session", { method: "POST", body: JSON.stringify({ email, password }) })); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Sign in failed."); }
    finally { setBusy(false); }
  }
  return <main className="login-page"><form className="login-card" onSubmit={submit}><a className="brand login-brand" href="/"><span className="brand-mark">O</span><span>orbit<span className="brand-light">proposal</span></span></a><p className="eyebrow">PLATFORM ADMIN</p><h1>Sign in to Orbit</h1><p className="muted">Manage connected Proposal Manager organizations.</p>{error && <div className="alert error">{error}</div>}<label>Email<input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required /></label><label>Password<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label><button className="primary-button full" disabled={busy}>{busy ? "Signing in." : "Sign in"}</button><p className="login-note"><ShieldCheck size={15} /> Platform access is protected by the Orbit operator account.</p></form></main>;
}

function OverviewPage({ overview, refreshing, onRefresh, onOpenOrganizations }: { overview: Overview | null; refreshing: boolean; onRefresh: () => void; onOpenOrganizations: () => void }) {
  const connected = overview?.connected === true;
  const orgs = overview?.organizations ?? [];
  return <>
    <div className="page-heading"><div><p className="eyebrow">PLATFORM ADMIN � OVERVIEW</p><h1>Organizations</h1><p className="muted">A live view of organizations managed by the connected Proposal Manager.</p></div><button className="secondary-button" onClick={onRefresh} disabled={refreshing}><RefreshCw size={15} className={refreshing ? "spin" : ""} /> Refresh</button></div>
    <div className={`connection-banner ${connected ? "connected" : "disconnected"}`}><span className="connection-icon"><i /></span><div><b>{connected ? "Proposal Manager connected" : "Proposal Manager not connected"}</b><p>{connected ? "Organization data is loaded from the configured Proposal Manager." : overview?.message ?? "Checking the configured Proposal Manager connection."}</p></div><span className="connection-state">{connected ? "CONNECTED" : "WAITING"}</span></div>
    <div className="metric-grid"><Metric label="Organizations" value={overview?.metrics?.organizations} icon={Building2} /><Metric label="Organization members" value={overview?.metrics?.members} icon={Users} /><Metric label="Connection" value={connected ? "Online" : "-"} icon={Gauge} /><Metric label="Platform events" value="-" icon={Activity} /></div>
    <section className="panel"><div className="panel-heading"><div><h2>Organizations</h2><p>Each row represents an organization in Proposal Manager.</p></div><button className="text-button" onClick={onOpenOrganizations}>View all <ArrowUpRight size={15} /></button></div>
      {orgs.length ? <OrganizationTable organizations={orgs.slice(0, 5)} /> : <EmptyState title={connected ? "No organizations yet" : "No organization data yet"} description={connected ? "The connected Proposal Manager has not returned any organizations." : "Connect a Proposal Manager to populate this dashboard. No sample rows are shown."} icon={Building2} />}
    </section>
    <p className="data-note"><ShieldCheck size={15} /> Orbit reads tenant details from Proposal Manager. Proposal content remains in Proposal Manager.</p>
  </>;
}

function OrganizationsPage({ overview, onRefresh, refreshing }: { overview: Overview | null; onRefresh: () => void; refreshing: boolean }) {
  const organizations = overview?.organizations ?? [];
  return <><div className="page-heading"><div><p className="eyebrow">PLATFORM ADMIN � ORGANIZATIONS</p><h1>Organizations</h1><p className="muted">Organizations are provisioned and owned by Proposal Manager.</p></div><button className="secondary-button" onClick={onRefresh} disabled={refreshing}><RefreshCw size={15} className={refreshing ? "spin" : ""} /> Refresh</button></div>
    {overview?.connected ? organizations.length ? <section className="panel"><div className="panel-heading"><div><h2>Connected organizations</h2><p>{organizations.length} returned by Proposal Manager</p></div></div><OrganizationTable organizations={organizations} /></section> : <section className="panel"><EmptyState title="No organizations yet" description="The connected Proposal Manager has not returned any organizations." icon={Building2} /></section> : <section className="panel"><EmptyState title="Connect a Proposal Manager" description={overview?.message ?? "Organization data will appear after the server-side connection is configured."} icon={Building2} /></section>}
  </>;
}

function OrganizationTable({ organizations }: { organizations: Organization[] }) {
  return <div className="table-wrap"><table><thead><tr><th>ORGANIZATION</th><th>MEMBERS</th><th>CREATED</th><th>STATUS</th></tr></thead><tbody>{organizations.map((organization) => <tr key={organization.id}><td><div className="org-cell"><span className="org-avatar">{organization.name.slice(0, 1).toUpperCase()}</span><span><b>{organization.name}</b><small>{organization.slug ?? organization.id}</small></span></div></td><td>{organization.memberCount}</td><td>{organization.createdAt ? new Date(organization.createdAt).toLocaleDateString() : "-"}</td><td><span className="status-pill">Connected</span></td></tr>)}</tbody></table></div>;
}

function Metric({ label, value, icon: Icon }: { label: string; value?: number | string; icon: typeof Building2 }) {
  return <article className="metric-card"><span className="metric-icon"><Icon size={18} /></span><span className="metric-label">{label}</span><strong>{value ?? "-"}</strong></article>;
}

function EmptySection({ title, description, icon }: { title: string; description: string; icon: typeof Building2 }) {
  const Icon = icon;
  return <><div className="page-heading"><div><p className="eyebrow">PLATFORM ADMIN</p><h1>{title}</h1><p className="muted">Orbit account information for connected Proposal Manager organizations.</p></div></div><section className="panel empty-panel"><EmptyState title="No data available yet" description={description} icon={Icon} /></section></>;
}

function ActivitySection() {
  const [items, setItems] = useState<{ id: string; action: string; actorEmail: string; targetType: string | null; createdAt: string }[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api<{ items: typeof items }>("/api/orbit/account/activity")
      .then((result) => setItems(result.items))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);
  return <><div className="page-heading"><div><p className="eyebrow">PLATFORM ADMIN � ACTIVITY</p><h1>Activity</h1><p className="muted">A record of Orbit Console access and organization reads.</p></div></div><section className="panel">{loading ? <div className="empty-state"><p>Loading activity.</p></div> : items.length ? <div className="table-wrap"><table><thead><tr><th>WHEN</th><th>EVENT</th><th>OPERATOR</th><th>SOURCE</th></tr></thead><tbody>{items.map((item) => <tr key={item.id}><td>{new Date(item.createdAt).toLocaleString()}</td><td><b>{item.action.replaceAll("_", " ")}</b></td><td>{item.actorEmail}</td><td>{item.targetType ?? "Orbit Console"}</td></tr>)}</tbody></table></div> : <EmptyState title="No activity recorded yet" description="Successful sign-ins and organization lookups will appear here." icon={Activity} />}</section></>;
}

function EmptyState({ title, description, icon }: { title: string; description: string; icon: typeof Building2 }) {
  const Icon = icon;
  return <div className="empty-state"><span className="empty-icon"><Icon size={21} /></span><h3>{title}</h3><p>{description}</p></div>;
}
