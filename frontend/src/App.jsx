import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight, Bell, Buildings, CalendarDots, ChartBar, CheckCircle, ClipboardText, CloudCheck, CloudSlash,
  Gauge, List, Package, Play, ShieldCheck, SignOut, Swap, Wrench, X,
} from "@phosphor-icons/react";
import { Toast } from "./components/ui";
import { seed } from "./data";
import { Dashboard } from "./features/platform";
import { Assets, Organization } from "./features/assets";
import { Allocation, Booking } from "./features/operations";
import { Audit, Maintenance, Notifications, Reports } from "./features/insights";

const nav = [
  ["dashboard", "Dashboard", Gauge], ["organization", "Organization setup", Buildings],
  ["assets", "Assets", Package], ["allocation", "Allocation & transfer", Swap],
  ["booking", "Resource booking", CalendarDots], ["maintenance", "Maintenance", Wrench],
  ["audit", "Audit", ClipboardText], ["reports", "Reports", ChartBar],
  ["notifications", "Notifications", Bell],
];
const pages = { dashboard: Dashboard, organization: Organization, assets: Assets, allocation: Allocation, booking: Booking, maintenance: Maintenance, audit: Audit, reports: Reports, notifications: Notifications };
const storageKey = "assetflow-demo";

function useStore(notify) {
  const [data, setData] = useState(() => { const saved = JSON.parse(localStorage.getItem(storageKey) || "null"); return saved ? { ...seed, ...saved, categories: saved.categories || seed.categories } : seed; });
  const [sync, setSync] = useState("checking");
  useEffect(() => { fetch("/api/bootstrap").then(r => r.ok ? r.json() : Promise.reject()).then(remote => { setData(remote); setSync("synced"); localStorage.setItem(storageKey, JSON.stringify(remote)); }).catch(() => setSync("local")); }, []);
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

function Home({ data, onLogin }) {
  const available = data.assets.filter(a => a.status === "Available").length;
  const allocated = data.assets.filter(a => a.status === "Allocated").length;
  const openMaintenance = data.maintenance.filter(x => x.status !== "Resolved").length;
  const assetHealth = data.assets.length ? Math.round((available / data.assets.length) * 100) : 0;
  const focus = id => document.getElementById(id)?.focus();
  const alerts = [
    ["Double allocation guard", "Transfer required before reassignment"],
    ["Booking conflict check", "Conference room overlap blocked"],
    ["Audit discrepancy", "2 items need review"],
  ];
  return <main className="landing-shell">
    <nav className="landing-nav">
      <a className="landing-logo" href="#overview" aria-label="AssetFlow home"><span><Package weight="fill" /></span>AssetFlow</a>
      <div className="landing-links" aria-label="Product sections">
        <a href="#overview">Home</a>
        <button type="button" onClick={() => focus("preview")}>Workflows</button>
        <button type="button" onClick={() => focus("security")}>Security</button>
      </div>
      <button className="landing-signin" onClick={onLogin}>Sign in</button>
    </nav>

    <section className="landing-hero" id="overview">
      <div className="hero-copy">
        <p className="hero-badge"><ShieldCheck weight="fill" /> Local-first enterprise asset operations</p>
        <h1>Track every asset.<br />Run every workflow.<br /><i>Clearly.</i></h1>
        <p className="hero-subtitle">AssetFlow brings registration, guarded allocation and transfer, shared-resource booking, maintenance, and audit traceability into one reliable workspace.</p>
        <div className="hero-actions">
          <button className="primary hero-primary" onClick={onLogin}>Open demo workspace <ArrowRight /></button>
          <button className="hero-play" onClick={() => focus("preview")} aria-label="Explore AssetFlow workflows"><Play weight="fill" /></button>
        </div>
        <p className="hero-footnote" id="security" tabIndex="-1"><ShieldCheck weight="fill" /> Built for traceability, with local PostgreSQL support.</p>
      </div>

      <div className="hero-preview" id="preview" tabIndex="-1" aria-label="AssetFlow dashboard preview">
        <div className="preview-glass">
          <div className="preview-topbar">
            <div className="preview-brand"><span><Package weight="fill" /></span><b>AssetFlow</b><small>Operations</small></div>
            <div className="preview-search">Search tag, serial, employee <kbd>⌘K</kbd></div>
            <span className="preview-register">Register asset</span>
            <i>VS</i>
          </div>
          <div className="preview-grid">
            <aside>
              {["Dashboard", "Assets", "Allocation", "Booking", "Maintenance", "Audit"].map((item, index) => <span className={index === 0 ? "active" : ""} key={item}>{item}</span>)}
            </aside>
            <section>
              <div className="preview-actions"><b>Register asset</b><span>Book resource</span><span>Raise request</span></div>
              <div className="preview-head"><div><small>Today’s overview</small><strong>Welcome, Jane</strong></div><em>PostgreSQL ready</em></div>
              <div className="preview-metrics">
                <article><small>Available</small><b>{available}</b></article>
                <article><small>Allocated</small><b>{allocated}</b></article>
                <article><small>Maintenance</small><b>{openMaintenance}</b></article>
                <article><small>Bookings</small><b>{data.bookings.length}</b></article>
              </div>
              <div className="preview-columns">
                <div className="preview-card">
                  <div><small>Asset health</small><b>{assetHealth}%</b></div>
                  <svg className="preview-chart" viewBox="0 0 280 72" role="img" aria-label="Asset health is trending upward"><defs><linearGradient id="asset-health-fill" x1="0" x2="0" y1="0" y2="1"><stop stopColor="currentColor" stopOpacity=".2" /><stop offset="1" stopColor="currentColor" stopOpacity="0" /></linearGradient></defs><path d="M0 61C18 55 24 47 42 49S68 58 86 43S111 32 129 38S151 46 171 31S200 15 219 24S245 36 280 8V72H0Z" fill="url(#asset-health-fill)" /><path d="M0 61C18 55 24 47 42 49S68 58 86 43S111 32 129 38S151 46 171 31S200 15 219 24S245 36 280 8" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
                  {data.assets.slice(0, 3).map(asset => <span key={asset.id}><em>{asset.tag}</em><b>{asset.name}</b><small>{asset.status}</small></span>)}
                </div>
                <div className="preview-card alerts">
                  <div><small>Protected workflows</small><b>3 live</b></div>
                  {alerts.map(([title, note]) => <span key={title}><em>✓</em><b>{title}</b><small>{note}</small></span>)}
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </section>
  </main>;
}

function Login({ onLogin, onHome }) {
  const [signup, setSignup] = useState(false);
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState({ name: "", email: "admin@assetflow.com", password: "assetflow" });
  const submit = e => { e.preventDefault(); onLogin(form.name || form.email.split("@")[0]); };
  return <main className="auth-shell">
    <section className="auth-brand">
      <div className="brand-mark"><Package weight="fill" /></div>
      <p className="eyebrow">Enterprise operations, simplified</p>
      <h1>Every asset.<br />Always accounted for.</h1>
      <p>Track ownership, prevent booking conflicts, and move maintenance work forward from one calm workspace.</p>
      <div className="auth-stats"><span><strong>99.8%</strong> accountability</span><span><strong>2.4x</strong> faster audits</span></div>
    </section>
    <form className="auth-card" onSubmit={submit}>
      <button className="back-home" type="button" onClick={onHome}>← Back to home</button>
      <div className="logo">Asset<span>Flow</span></div>
      <div><p className="eyebrow">Welcome</p><h2>{signup ? "Create your workspace" : "Sign in to AssetFlow"}</h2><p>{signup ? "Start with an employee account. Admin access can be assigned later." : "Use the demo credentials to explore your operations workspace."}</p></div>
      {signup && <label>Full name<input required autoFocus value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Priya Shah" /></label>}
      <label>Work email<input required type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label>
      <label>Password<input required type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} /></label>
      {!signup && <button className="link" type="button" onClick={() => setNotice("For this demo, sign in with the credentials shown below.")}>Forgot password?</button>}
      {notice && <p className="success"><CheckCircle weight="fill" />{notice}</p>}
      <button className="primary wide">{signup ? "Create account" : "Sign in"}</button>
      <button className="switch" type="button" onClick={() => setSignup(!signup)}>{signup ? "Already have an account? Sign in" : "New here? Create an account"}</button>
      <small>Demo: admin@assetflow.com / assetflow</small>
    </form>
  </main>;
}

function Command({ data, go, close }) {
  const [q, setQ] = useState("");
  const results = useMemo(() => [
    ...nav.map(([id, label]) => ({ id, label, meta: "Navigate" })),
    ...data.assets.map(a => ({ id: "assets", label: a.name, meta: `${a.tag} · ${a.status}` })),
  ].filter(x => `${x.label} ${x.meta}`.toLowerCase().includes(q.toLowerCase())).slice(0, 7), [q, data]);
  return <div className="modal-backdrop" onMouseDown={close}><div className="command" onMouseDown={e => e.stopPropagation()}>
    <div className="command-input"><List /><input autoFocus placeholder="Search pages and assets..." value={q} onChange={e => setQ(e.target.value)} /><button className="icon" aria-label="Close search" onClick={close}><X /></button></div>
    {results.map(x => <button key={`${x.id}-${x.label}`} onClick={() => { go(x.id); close(); }}><span>{x.label}</span><small>{x.meta}</small></button>)}
  </div></div>;
}

export function App() {
  const [user, setUser] = useState(() => sessionStorage.getItem("assetflow-user"));
  const [entry, setEntry] = useState("home");
  const [page, setPage] = useState("dashboard");
  const [toast, setToast] = useState("");
  const [data, update, sync] = useStore(setToast);
  const [menu, setMenu] = useState(false);
  const [command, setCommand] = useState(false);
  useEffect(() => {
    const down = e => { if ((e.ctrlKey || e.metaKey) && e.key === "k") { e.preventDefault(); setCommand(true); } };
    addEventListener("keydown", down); return () => removeEventListener("keydown", down);
  }, []);
  if (!user) return entry === "login"
    ? <Login onHome={() => setEntry("home")} onLogin={name => { sessionStorage.setItem("assetflow-user", name); setUser(name); }} />
    : <Home data={data} onLogin={() => setEntry("login")} />;
  const Page = pages[page];
  const currentLabel = nav.find(([id]) => id === page)?.[1];
  const unread = data.activities.filter(activity => !activity.read).length;
  const initials = user.split(/\s|@/).filter(Boolean).slice(0, 2).map(part => part[0].toUpperCase()).join("");
  return <div className="app-shell">
    <aside className={menu ? "sidebar open" : "sidebar"}>
      <div className="logo">Asset<span>Flow</span></div>
      <nav>{nav.map(([id, label, Icon]) => <button className={page === id ? "active" : ""} key={id} onClick={() => { setPage(id); setMenu(false); }}><Icon weight={page === id ? "fill" : "regular"} />{label}{id === "notifications" && unread > 0 && <b>{unread}</b>}</button>)}</nav>
      <div className="sidebar-user"><div className="avatar">{initials}</div><span><strong>{user}</strong><small>Workspace admin</small></span><button className="icon" aria-label="Sign out" title="Sign out" onClick={() => { sessionStorage.clear(); setUser(null); }}><SignOut /></button></div>
    </aside>
    <main className="workspace">
      <header><button className="mobile-menu icon" aria-label="Open navigation" onClick={() => setMenu(!menu)}><List /></button><div><p className="eyebrow">AssetFlow / {currentLabel}</p><h1>{currentLabel}</h1></div><span className={`sync-state ${sync}`} title={sync === "synced" ? "Connected to PostgreSQL" : "Changes are saved in this browser"}>{sync === "synced" ? <CloudCheck weight="fill" /> : <CloudSlash />}<span>{sync === "checking" ? "Connecting" : sync === "synced" ? "Database synced" : "Local mode"}</span></span><button className="search-trigger" onClick={() => setCommand(true)}>Search anything <kbd>Ctrl K</kbd></button><button className="icon notification" aria-label="Open notifications" onClick={() => setPage("notifications")}><Bell />{unread > 0 && <i />}</button><div className="avatar">{initials}</div></header>
      <div className="page"><Page data={data} update={update} go={setPage} user={user} /></div>
    </main>
    {menu && <button className="nav-scrim" aria-label="Close navigation" onClick={() => setMenu(false)} />}
    {command && <Command data={data} go={setPage} close={() => setCommand(false)} />}
    {toast && <Toast message={toast} close={() => setToast("")} />}
  </div>;
}
