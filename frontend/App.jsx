import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight, Bell, Buildings, CalendarDots, ChartBar, CheckCircle, ClipboardText, CloudCheck, CloudSlash,
  Database as DatabaseIcon, Gauge, List, Moon, Package, ShieldCheck, SignOut, Sun, Swap, Wrench, X,
} from "@phosphor-icons/react";
import { Toast } from "./components/ui";
import { seed } from "./data";
import { Dashboard } from "./features/platform";
import { Assets, Organization } from "./features/assets";
import { Allocation, Booking } from "./features/operations";
import { Audit, Maintenance, Notifications, Reports } from "./features/insights";
import { DatabaseCenter } from "./features/database";

const nav = [
  ["dashboard", "Dashboard", Gauge], ["organization", "Organization setup", Buildings],
  ["assets", "Assets", Package], ["allocation", "Allocation & transfer", Swap],
  ["booking", "Resource booking", CalendarDots], ["maintenance", "Maintenance", Wrench],
  ["audit", "Audit", ClipboardText], ["reports", "Reports", ChartBar],
  ["database", "Database", DatabaseIcon],
  ["notifications", "Notifications", Bell],
];
const pages = { dashboard: Dashboard, organization: Organization, assets: Assets, allocation: Allocation, booking: Booking, maintenance: Maintenance, audit: Audit, reports: Reports, database: DatabaseCenter, notifications: Notifications };
const pageRoles = { organization: ["Admin"], audit: ["Admin", "Asset Manager"], reports: ["Admin", "Asset Manager", "Department Head"], database: ["Admin", "Asset Manager"] };
const landingModules = [
  ["Organization setup", "Departments, categories, employees, and controlled role assignment.", Buildings],
  ["Asset directory", "Registration, lifecycle status, search, location, condition, and history.", Package],
  ["Allocation & transfer", "Double-allocation prevention with traceable approval requests.", Swap],
  ["Resource booking", "Time-slot reservations with database-backed overlap protection.", CalendarDots],
  ["Maintenance", "Approval, technician assignment, progress, and return to service.", Wrench],
  ["Physical audits", "Scheduled verification and automatic discrepancy reporting.", ClipboardText],
  ["Reports & analytics", "Utilization trends, maintenance frequency, idle assets, and exports.", ChartBar],
  ["Activity center", "Role-aware notifications and a searchable operational audit trail.", Bell],
  ["Database control", "Live schema telemetry, constraints, indexes, extensions, and trigger history.", DatabaseIcon],
];
const storageKey = "assetflow-demo";

function useStore(notify, authenticated) {
  const [data, setData] = useState(() => { const saved = JSON.parse(localStorage.getItem(storageKey) || "null"); return saved ? { ...seed, ...saved, categories: saved.categories || seed.categories } : seed; });
  const [sync, setSync] = useState("checking");
  useEffect(() => { if (!authenticated) return; fetch("/api/bootstrap").then(r => r.ok ? r.json() : Promise.reject()).then(remote => { setData(remote); setSync("synced"); localStorage.setItem(storageKey, JSON.stringify(remote)); }).catch(() => setSync("local")); }, [authenticated]);
  const update = (recipe, activity, request) => setData(current => {
    const next = structuredClone(current);
    recipe(next);
    if (activity) next.activities.unshift({ id: crypto.randomUUID(), type: "update", time: "Just now", text: activity });
    localStorage.setItem(storageKey, JSON.stringify(next));
    if (request) fetch(request.path, { method: request.method || "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(request.body) }).then(r => r.ok ? setSync("synced") : Promise.reject()).catch(() => setSync("local"));
    if (activity) notify(activity);
    return next;
  });
  return [data, update, sync];
}

function ThemeToggle({ theme, toggle }) {
  const dark = theme === "dark";
  return <button className="theme-toggle" type="button" onClick={toggle} aria-label={`Switch to ${dark ? "light" : "dark"} theme`} title={`Switch to ${dark ? "light" : "dark"} theme`}>{dark ? <Sun /> : <Moon />}</button>;
}

function Home({ data, onOpen, theme, toggleTheme, user, sync }) {
  const available = data.assets.filter(a => a.status === "Available").length;
  const allocated = data.assets.filter(a => a.status === "Allocated").length;
  const openMaintenance = data.maintenance.filter(x => x.status !== "Resolved").length;
  const assetHealth = data.assets.length ? Math.round((available / data.assets.length) * 100) : 0;
  const show = id => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  const previewName = user?.name || "System Admin";
  const previewInitials = previewName.split(" ").filter(Boolean).slice(0, 2).map(part => part[0]).join("").toUpperCase();
  const syncLabel = sync === "synced" ? "PostgreSQL synced" : sync === "checking" ? "Connecting database" : "Local preview";
  return <main className="landing-shell">
    <video className="landing-video" autoPlay muted loop playsInline preload="metadata" aria-hidden="true"><source src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260319_015952_e1deeb12-8fb7-4071-a42a-60779fc64ab6.mp4" type="video/mp4" /></video>
    <nav className="landing-nav">
      <button className="landing-logo" type="button" onClick={() => scrollTo({ top: 0, behavior: "smooth" })} aria-label="AssetFlow home"><span><Package weight="fill" /></span>AssetFlow</button>
      <div className="landing-actions"><ThemeToggle theme={theme} toggle={toggleTheme} /><button className="landing-signin" onClick={onOpen}>{user ? "Open workspace" : "Sign in"}</button></div>
    </nav>

    <section className="landing-hero" id="overview">
      <div className="hero-copy">
        <p className="hero-badge"><ShieldCheck weight="fill" /> Enterprise asset operations, simplified</p>
        <h1>The future of <i>smarter</i><br />asset operations.</h1>
        <p className="hero-subtitle">Track assets, prevent allocation conflicts, coordinate shared resources, and move maintenance forward—so every team can operate with clarity.</p>
        <div className="hero-actions">
          <button className="primary hero-primary" onClick={onOpen}>{user ? "Return to workspace" : "Open demo workspace"} <ArrowRight /></button>
          <button className="hero-play" onClick={() => show("features")} aria-label="Explore AssetFlow platform"><ChartBar weight="fill" /></button>
        </div>
        <p className="hero-footnote"><ShieldCheck weight="fill" /> Built for traceability, with local PostgreSQL support.</p>
      </div>

      <div className="hero-preview" id="preview" tabIndex="-1" aria-label="AssetFlow dashboard preview">
        <div className="preview-glass">
          <div className="preview-topbar">
            <div className="preview-brand"><span><Package weight="fill" /></span><b>AssetFlow</b><small>Operations</small></div>
            <div className="preview-search">Search tag, serial, employee <kbd>⌘K</kbd></div>
            <span className="preview-register">Register asset</span>
            <span className="preview-avatar" title={`${previewName} · ${syncLabel}`}>{previewInitials}</span>
          </div>
          <div className="preview-grid">
            <aside>
              <small>Workspace</small>
              {["Dashboard", "Assets", "Allocation", "Booking"].map((item, index) => <span className={index === 0 ? "active" : ""} key={item}>{item}</span>)}
              <small>Workflows</small>
              {["Maintenance", "Audit", "Reports", "Notifications"].map(item => <span key={item}>{item}</span>)}
            </aside>
            <section>
              <div className="preview-head"><div><small>Today’s overview</small><strong>Welcome, {user?.name?.split(" ")[0] || "Jane"}</strong></div><em>{syncLabel}</em></div>
              <div className="preview-actions"><b>Register asset</b><span>Book resource</span><span>Request transfer</span><span>Raise maintenance</span><em>Customize</em></div>
              <div className="preview-overview">
                <article className="preview-card preview-utilization">
                  <header><span><small>Asset utilization</small><b>{assetHealth}%</b></span><em>Live portfolio</em></header>
                  <div className="preview-trend"><span>Last 30 days</span><b>+8.4%</b><em>{openMaintenance} service items</em></div>
                  <svg className="preview-chart" viewBox="0 0 560 118" role="img" aria-label={`Asset utilization is ${assetHealth} percent`}><defs><linearGradient id="asset-health-fill" x1="0" x2="0" y1="0" y2="1"><stop stopColor="currentColor" stopOpacity=".2" /><stop offset="1" stopColor="currentColor" stopOpacity="0" /></linearGradient></defs><path d="M0 96C42 87 55 75 92 79S142 92 184 66S237 53 278 60S333 72 374 46S437 20 472 34S520 46 560 12V118H0Z" fill="url(#asset-health-fill)" /><path d="M0 96C42 87 55 75 92 79S142 92 184 66S237 53 278 60S333 72 374 46S437 20 472 34S520 46 560 12" fill="none" stroke="currentColor" strokeWidth="2.5" /></svg>
                </article>
                <article className="preview-card preview-portfolio">
                  <header><span><small>Asset portfolio</small><b>{data.assets.length} tracked</b></span><em>···</em></header>
                  {[["Available", available], ["Allocated", allocated], ["Maintenance", openMaintenance], ["Active bookings", data.bookings.length]].map(([label, value]) => <span key={label}><b>{label}</b><strong>{value}</strong></span>)}
                </article>
              </div>
              <div className="preview-activity">
                <header><strong>Recent activity</strong><span>View all</span></header>
                <div className="preview-table">
                  <div className="preview-table-head"><span>Time</span><span>Activity</span><span>Module</span><span>Status</span></div>
                  {data.activities.slice(0, 4).map(activity => <div className="preview-table-row" key={activity.id}><time>{activity.time}</time><strong>{activity.text}</strong><span>{activity.type}</span><em className={activity.type === "audit" || activity.type === "maintenance" ? "review" : "complete"}>{activity.type === "audit" || activity.type === "maintenance" ? "Review" : "Completed"}</em></div>)}
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </section>
    <section className="landing-proof" aria-label="AssetFlow platform summary">
      <span><strong>{data.assets.length}</strong><small>Tracked assets in the demo workspace</small></span>
      <span><strong>4</strong><small>Permission-aware organization roles</small></span>
      <span><strong>8</strong><small>Connected operational modules</small></span>
      <span><strong>100%</strong><small>Local PostgreSQL ownership</small></span>
    </section>
    <section className="landing-features" id="features">
      <div className="landing-section-head"><p className="eyebrow">Complete operational coverage</p><h2>One system for the full asset lifecycle.</h2><p>Every module in the supplied AssetFlow flow is connected, permission-aware, and backed by the same local database.</p></div>
      <div className="landing-module-grid">{landingModules.map(([title, text, Icon]) => <article className="landing-module" key={title}><span><Icon weight="duotone" /></span><div><h3>{title}</h3><p>{text}</p></div></article>)}</div>
    </section>
    <section className="landing-governance">
      <div><p className="eyebrow">Governance without friction</p><h2>Right action. Right person. Full traceability.</h2><p>Signup creates an Employee account only. Administrators assign elevated roles from the employee directory, while the API enforces every protected action.</p><button className="primary" onClick={onOpen}>{user ? "Open your workspace" : "Try the role-aware demo"}<ArrowRight /></button></div>
      <div className="landing-role-grid">{[["Admin", "Organization, roles, audits, and global analytics"], ["Asset Manager", "Registration, allocation, approvals, and resolution"], ["Department Head", "Department requests, bookings, and reporting"], ["Employee", "Assigned assets, bookings, returns, and maintenance"]].map(([role, detail]) => <article key={role}><strong>{role}</strong><p>{detail}</p><ShieldCheck weight="fill" /></article>)}</div>
    </section>
    <footer className="landing-footer"><span className="landing-logo"><i><Package weight="fill" /></i>AssetFlow</span><p>Enterprise asset and resource management, running on your infrastructure.</p><button type="button" onClick={() => scrollTo({ top: 0, behavior: "smooth" })}>Back to top</button></footer>
  </main>;
}

function Login({ onLogin, onHome, theme, toggleTheme }) {
  const [signup, setSignup] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ name: "", email: "admin@assetflow.com", password: "AssetFlow#2026" });
  const submit = async event => {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch(`/api/auth/${signup ? "signup" : "login"}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to sign in");
      onLogin(result.user);
    } catch (failure) { setError(failure.message === "Failed to fetch" ? "The authentication server is unavailable. Start the backend and PostgreSQL, then try again." : failure.message); }
    finally { setBusy(false); }
  };
  return <main className="auth-shell">
    <section className="auth-brand">
      <div className="brand-mark"><Package weight="fill" /></div>
      <p className="eyebrow">Enterprise operations, simplified</p>
      <h1>Every asset.<br />Always accounted for.</h1>
      <p>Track ownership, prevent booking conflicts, and move maintenance work forward from one calm workspace.</p>
      <div className="auth-stats"><span><strong>99.8%</strong> accountability</span><span><strong>2.4x</strong> faster audits</span></div>
    </section>
    <form className="auth-card" onSubmit={submit}>
      <div className="auth-theme"><ThemeToggle theme={theme} toggle={toggleTheme} /></div>
      <button className="back-home" type="button" onClick={onHome}>← Back to home</button>
      <button className="logo logo-home" type="button" onClick={onHome}>Asset<span>Flow</span></button>
      <div><p className="eyebrow">Welcome</p><h2>{signup ? "Create your workspace" : "Sign in to AssetFlow"}</h2><p>{signup ? "Start with an employee account. Admin access can be assigned later." : "Use the demo credentials to explore your operations workspace."}</p></div>
      {signup && <label>Full name<input required autoFocus value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Priya Shah" /></label>}
      <label>Work email<input required type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label>
      <label>Password<input required type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} /></label>
      {!signup && <button className="link" type="button" onClick={() => setNotice("For this demo, sign in with the credentials shown below.")}>Forgot password?</button>}
      {notice && <p className="success"><CheckCircle weight="fill" />{notice}</p>}
      {error && <p className="error">{error}</p>}
      <button className="primary wide" disabled={busy}>{busy ? "Please wait…" : signup ? "Create employee account" : "Sign in"}</button>
      <button className="switch" type="button" onClick={() => { setSignup(!signup); setError(""); }}>{signup ? "Already have an account? Sign in" : "New here? Create an employee account"}</button>
      <small>Admin: admin@assetflow.com / AssetFlow#2026<br />Employee: priya@assetflow.local / Employee#2026</small>
    </form>
  </main>;
}

function Command({ data, go, close, items }) {
  const [q, setQ] = useState("");
  const results = useMemo(() => [
    ...items.map(([id, label]) => ({ id, label, meta: "Navigate" })),
    ...data.assets.map(a => ({ id: "assets", label: a.name, meta: `${a.tag} · ${a.status}` })),
  ].filter(x => `${x.label} ${x.meta}`.toLowerCase().includes(q.toLowerCase())).slice(0, 7), [q, data, items]);
  return <div className="modal-backdrop" onMouseDown={close}><div className="command" onMouseDown={e => e.stopPropagation()}>
    <div className="command-input"><List /><input autoFocus placeholder="Search pages and assets..." value={q} onChange={e => setQ(e.target.value)} /><button className="icon" aria-label="Close search" onClick={close}><X /></button></div>
    {results.map(x => <button key={`${x.id}-${x.label}`} onClick={() => { go(x.id); close(); }}><span>{x.label}</span><small>{x.meta}</small></button>)}
  </div></div>;
}

export function App() {
  const [user, setUser] = useState(() => { try { return JSON.parse(sessionStorage.getItem("assetflow-user")); } catch { return null; } });
  const [theme, setTheme] = useState(() => localStorage.getItem("assetflow-theme") || "light");
  const [entry, setEntry] = useState("home");
  const [page, setPage] = useState("dashboard");
  const [toast, setToast] = useState("");
  const [data, update, sync] = useStore(setToast, Boolean(user));
  const [menu, setMenu] = useState(false);
  const [command, setCommand] = useState(false);
  const visibleNav = nav.filter(([id]) => !pageRoles[id] || pageRoles[id].includes(user?.role));
  const toggleTheme = () => setTheme(current => current === "light" ? "dark" : "light");
  const login = account => { sessionStorage.setItem("assetflow-user", JSON.stringify(account)); setUser(account); setEntry("app"); };
  const logout = async () => { try { await fetch("/api/auth/logout", { method: "POST" }); } finally { sessionStorage.removeItem("assetflow-user"); setUser(null); setEntry("home"); setPage("dashboard"); } };
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem("assetflow-theme", theme); }, [theme]);
  useEffect(() => { fetch("/api/auth/session").then(response => response.ok ? response.json() : Promise.reject()).then(result => { sessionStorage.setItem("assetflow-user", JSON.stringify(result.user)); setUser(result.user); }).catch(() => { sessionStorage.removeItem("assetflow-user"); setUser(null); }); }, []);
  useEffect(() => {
    const down = e => { if ((e.ctrlKey || e.metaKey) && e.key === "k") { e.preventDefault(); setCommand(true); } };
    addEventListener("keydown", down); return () => removeEventListener("keydown", down);
  }, []);
  if (entry === "home") return <Home data={data} user={user} sync={sync} onOpen={() => setEntry(user ? "app" : "login")} theme={theme} toggleTheme={toggleTheme} />;
  if (!user) return <Login onHome={() => setEntry("home")} onLogin={login} theme={theme} toggleTheme={toggleTheme} />;
  const Page = pages[page];
  const currentLabel = nav.find(([id]) => id === page)?.[1];
  const unread = data.activities.filter(activity => !activity.read).length;
  const initials = user.name.split(/\s|@/).filter(Boolean).slice(0, 2).map(part => part[0].toUpperCase()).join("");
  return <div className="app-shell">
    <aside className={menu ? "sidebar open" : "sidebar"}>
      <button className="logo logo-home" type="button" onClick={() => setEntry("home")} aria-label="Open AssetFlow home page">Asset<span>Flow</span></button>
      <nav>{visibleNav.map(([id, label, Icon]) => <button className={page === id ? "active" : ""} key={id} onClick={() => { setPage(id); setMenu(false); }}><Icon weight={page === id ? "fill" : "regular"} />{label}{id === "notifications" && unread > 0 && <b>{unread}</b>}</button>)}</nav>
      <div className="sidebar-user"><div className="avatar">{initials}</div><span><strong>{user.name}</strong><small>{user.role}</small></span><button className="icon" aria-label="Sign out" title="Sign out" onClick={logout}><SignOut /></button></div>
    </aside>
    <main className="workspace">
      <header><button className="mobile-menu icon" aria-label="Open navigation" onClick={() => setMenu(!menu)}><List /></button><div><p className="eyebrow">AssetFlow / {currentLabel}</p><h1>{currentLabel}</h1></div><span className={`sync-state ${sync}`} title={sync === "synced" ? "Connected to PostgreSQL" : "Changes are saved in this browser"}>{sync === "synced" ? <CloudCheck weight="fill" /> : <CloudSlash />}<span>{sync === "checking" ? "Connecting" : sync === "synced" ? "Database synced" : "Local mode"}</span></span><button className="search-trigger" onClick={() => setCommand(true)}>Search anything <kbd>Ctrl K</kbd></button><ThemeToggle theme={theme} toggle={toggleTheme} /><button className="icon notification" aria-label="Open notifications" onClick={() => setPage("notifications")}><Bell />{unread > 0 && <i />}</button><div className="avatar">{initials}</div></header>
      <div className="page"><Page data={data} update={update} go={setPage} user={user} /></div>
    </main>
    {menu && <button className="nav-scrim" aria-label="Close navigation" onClick={() => setMenu(false)} />}
    {command && <Command data={data} go={setPage} close={() => setCommand(false)} items={visibleNav} />}
    {toast && <Toast message={toast} close={() => setToast("")} />}
  </div>;
}
