import { ArrowRight, CalendarDots, CheckCircle, Clock, Database, Package, Plus, Swap, Warning, Wrench } from "@phosphor-icons/react";

const Metric = ({ icon: Icon, label, value, note, tone = "mint" }) => <article className="metric">
  <span className={`metric-icon ${tone}`}><Icon weight="fill" /></span><div><p>{label}</p><strong>{value}</strong><small>{note}</small></div>
</article>;

export function Dashboard({ data, go, user }) {
  const available = data.assets.filter(a => a.status === "Available").length;
  const allocated = data.assets.filter(a => a.status === "Allocated").length;
  const openMaintenance = data.maintenance.filter(x => x.status !== "Resolved").length;
  const today = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
  const name = user.name.split(" ")[0];
  const canManageAssets = ["Admin", "Asset Manager"].includes(user.role);
  const canAudit = canManageAssets;
  return <>
    <section className="welcome"><div><p className="eyebrow">{today} · {user.role}</p><h2>Good morning, {name}</h2><p>Here is what needs your attention across the organization today.</p></div>{canManageAssets && <button className="primary" onClick={() => go("assets")}><Plus /> Register asset</button>}</section>
    <section className="metrics-grid">
      <Metric icon={Package} label="Available assets" value={available} note="Ready to allocate" />
      <Metric icon={CheckCircle} label="Allocated" value={allocated} note="Across 3 departments" tone="blue" />
      <Metric icon={Wrench} label="Open maintenance" value={openMaintenance} note="1 awaiting approval" tone="orange" />
      <Metric icon={CalendarDots} label="Active bookings" value={data.bookings.length} note="1 room booked today" tone="purple" />
    </section>
    <div className="dashboard-grid">
      <section className="panel attention"><div className="panel-head"><div><p className="eyebrow">Needs attention</p><h3>Operational alerts</h3></div><span className="count">{canAudit ? 3 : 2} open</span></div>
        <button onClick={() => go("allocation")}><span className="alert-icon red"><Warning weight="fill" /></span><span><strong>3 assets overdue for return</strong><small>Oldest return is 6 days overdue</small></span><ArrowRight /></button>
        <button onClick={() => go("maintenance")}><span className="alert-icon orange"><Clock weight="fill" /></span><span><strong>Maintenance approval pending</strong><small>Projector AF-0062 requires review</small></span><ArrowRight /></button>
        {canAudit && <button onClick={() => go("audit")}><span className="alert-icon blue"><Swap weight="fill" /></span><span><strong>Q3 audit in progress</strong><small>2 discrepancies require resolution</small></span><ArrowRight /></button>}
      </section>
      <section className="panel activity"><div className="panel-head"><div><p className="eyebrow">Live workspace</p><h3>Recent activity</h3></div><button className="link" onClick={() => go("notifications")}>View all</button></div>
        {data.activities.slice(0, 5).map((a, i) => <div className="activity-row" key={a.id}><span className={`activity-dot dot-${i % 4}`} /><div><strong>{a.text}</strong><small>{a.time}</small></div></div>)}
      </section>
    </div>
    <section className="quick-actions"><div><p className="eyebrow">Quick actions</p><h3>Move work forward</h3></div>{canManageAssets && <button onClick={() => go("assets")}><Package />Register asset</button>}<button onClick={() => go("booking")}><CalendarDots />Book resource</button><button onClick={() => go("maintenance")}><Wrench />Raise request</button>{canManageAssets && <button onClick={() => go("database")}><Database />Database health</button>}</section>
  </>;
}
