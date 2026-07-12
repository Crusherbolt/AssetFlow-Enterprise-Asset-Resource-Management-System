import { Bell, Check, CheckCircle, ClipboardText, DownloadSimple, MagnifyingGlass, Plus, TrendUp, Warning, Wrench } from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import { EmptyState, Modal } from "../../components/ui";

const stages = ["Pending", "Approved", "Technician", "In progress", "Resolved"];
const next = status => stages[Math.min(stages.indexOf(status) + 1, stages.length - 1)];

function MaintenanceModal({ close, data, update }) {
  const [form, setForm] = useState({ asset: data.assets[0]?.tag || "Unassigned", title: "", tech: "" });
  const save = event => { event.preventDefault(); const request = { ...form, id: Date.now(), status: "Pending" }; update(d => d.maintenance.unshift(request), `Maintenance request raised for ${form.asset}`, { path: "/api/maintenance", body: form }); close(); };
  return <Modal close={close} eyebrow="Maintenance intake" title="Raise a maintenance request">
    <form onSubmit={save}><div className="form-grid"><label className="span-2">Asset<select autoFocus value={form.asset} onChange={event => setForm({ ...form, asset: event.target.value })}>{data.assets.map(asset => <option value={asset.tag} key={asset.id}>{asset.tag} · {asset.name}</option>)}</select></label><label className="span-2">Issue description<textarea required value={form.title} onChange={event => setForm({ ...form, title: event.target.value })} placeholder="Describe the fault, symptoms, or safety concern" /></label><label className="span-2">Preferred technician <small>(optional)</small><input value={form.tech} onChange={event => setForm({ ...form, tech: event.target.value })} placeholder="Leave unassigned for triage" /></label></div><div className="modal-actions"><button type="button" onClick={close}>Cancel</button><button className="primary"><Wrench /> Submit request</button></div></form>
  </Modal>;
}

export function Maintenance({ data, update, user }) {
  const [adding, setAdding] = useState(false);
  const canApprove = ["Admin", "Asset Manager"].includes(user.role);
  const move = item => update(d => {
    const request = d.maintenance.find(candidate => candidate.id === item.id); request.status = next(request.status);
    const asset = d.assets.find(candidate => candidate.tag === item.asset);
    if (asset) asset.status = request.status === "Resolved" ? "Available" : "Maintenance";
  }, `${item.asset} maintenance moved to ${next(item.status)}`, { path: `/api/maintenance/${item.id}`, method: "PATCH", body: { status: next(item.status) } });
  return <section className="panel fill"><div className="section-title"><div><p className="eyebrow">Approval workflow</p><h2>Maintenance board</h2><p>{canApprove ? "Approve work, assign technicians, and return healthy assets to service." : "Raise requests and follow their approval progress."}</p></div><button className="primary" onClick={() => setAdding(true)}><Plus /> Raise request</button></div><div className="feature-summary"><span><strong>{data.maintenance.filter(item => item.status !== "Resolved").length}</strong><small>Open requests</small></span><span><strong>{data.maintenance.filter(item => item.status === "Pending").length}</strong><small>Awaiting approval</small></span><span><strong>{data.maintenance.filter(item => item.tech).length}</strong><small>Technician assigned</small></span><span><strong>{data.maintenance.filter(item => item.status === "Resolved").length}</strong><small>Resolved</small></span></div><div className="kanban">{stages.map(stage => <section key={stage}><header><span>{stage}</span><b>{data.maintenance.filter(item => item.status === stage).length}</b></header>{data.maintenance.filter(item => item.status === stage).map(item => <article className={stage === "Resolved" ? "resolved" : ""} key={item.id}><small>{item.asset}</small><strong>{item.title}</strong>{item.tech && <p>Technician · {item.tech}</p>}<footer><span>{stage}</span>{canApprove && stage !== "Resolved" && <button onClick={() => move(item)}>Move forward</button>}</footer></article>)}</section>)}</div><p className="helper">Approving work moves the asset under maintenance. Resolving it returns the asset to available inventory.</p>{adding && <MaintenanceModal close={() => setAdding(false)} data={data} update={update} />}</section>;
}

export function Audit({ data, update }) {
  const [closed, setClosed] = useState(false);
  const discrepancies = data.audit.filter(item => item.result !== "Verified").length;
  const verified = data.audit.length - discrepancies;
  const setResult = (id, result) => update(d => { d.audit.find(item => item.id === id).result = result; }, result !== "Verified" ? `Audit discrepancy flagged for ${data.audit.find(item => item.id === id).tag}: ${result.toLowerCase()}` : `Asset ${data.audit.find(item => item.id === id).tag} verified`, { path: `/api/audit/${id}`, method: "PATCH", body: { result } });
  return <section className="panel fill"><div className="section-title"><div><p className="eyebrow">Q3 audit · Engineering</p><h2>Physical verification</h2><p>1–15 July · Auditors: A. Rao and S. Iqbal</p></div><button className="primary" onClick={() => setClosed(true)} disabled={closed}><ClipboardText />{closed ? "Audit closed" : "Close audit cycle"}</button></div>
    <div className="audit-summary"><span><strong>{data.audit.length}</strong><small>Expected assets</small></span><span><strong>{verified}</strong><small>Verified</small></span><span className="danger"><strong>{discrepancies}</strong><small>Discrepancies</small></span><span><strong>{Math.round(verified / data.audit.length * 100)}%</strong><small>Completion</small></span></div>
    <div className="table-wrap"><table><thead><tr><th>Asset</th><th>Expected location</th><th>Verification result</th></tr></thead><tbody>{data.audit.map(item => <tr key={item.id}><td><span className="asset-cell"><b>{item.asset[0]}</b><span><strong>{item.asset}</strong><small>{item.tag}</small></span></span></td><td>{item.expected}</td><td><div className="segmented">{["Verified", "Missing", "Damaged"].map(result => <button className={item.result === result ? result.toLowerCase() : ""} key={result} onClick={() => setResult(item.id, result)}>{result}</button>)}</div></td></tr>)}</tbody></table></div>{discrepancies > 0 && <p className="warning-banner"><Warning weight="fill" /><span><strong>{discrepancies} assets flagged</strong>A discrepancy report has been generated automatically.</span></p>}</section>;
}

function UtilizationPlot({ assets }) {
  const average = assets.length ? Math.round(assets.reduce((sum, asset) => sum + asset.utilization, 0) / assets.length) : 0;
  const values = [-18, -12, -14, -8, -5, -2, 0].map(change => Math.max(0, Math.min(100, average + change)));
  const labels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul"];
  const x = index => 58 + index * 86;
  const y = value => 210 - value * 1.62;
  const line = values.map((value, index) => `${index ? "L" : "M"}${x(index)} ${y(value)}`).join(" ");
  const area = `${line} L${x(values.length - 1)} 210 L${x(0)} 210 Z`;
  return <div className="analytics-plot">
    <div className="plot-summary"><span><strong>{average}%</strong><small>Average utilization</small></span><span className="positive"><TrendUp /> +8.4% over 7 months</span></div>
    <svg viewBox="0 0 620 250" role="img" aria-label={`Asset utilization trend from ${values[0]} percent in January to ${values.at(-1)} percent in July`}>
      <defs><linearGradient id="utilization-area" x1="0" x2="0" y1="0" y2="1"><stop stopColor="currentColor" stopOpacity=".2" /><stop offset="1" stopColor="currentColor" stopOpacity="0" /></linearGradient></defs>
      {[0, 25, 50, 75, 100].map(value => <g key={value}><line className="plot-gridline" x1="58" x2="574" y1={y(value)} y2={y(value)} /><text className="plot-axis" x="46" y={y(value) + 4} textAnchor="end">{value}%</text></g>)}
      <path className="plot-area" d={area} /><path className="plot-line" d={line} />
      {values.map((value, index) => <g key={labels[index]}><circle className="plot-dot" cx={x(index)} cy={y(value)} r="5"><title>{labels[index]}: {value}%</title></circle><text className="plot-axis" x={x(index)} y="234" textAnchor="middle">{labels[index]}</text></g>)}
    </svg>
  </div>;
}

export function Reports({ data }) {
  const used = [...data.assets].sort((a, b) => b.utilization - a.utilization);
  const max = Math.max(0, ...data.assets.map(asset => asset.utilization));
  const maintenanceStages = ["Pending", "Approved", "Technician", "In progress", "Resolved"];
  const exportCsv = () => { const rows = [["Tag", "Asset", "Department", "Status", "Utilization"], ...data.assets.map(asset => [asset.tag, asset.name, asset.department, asset.status, `${asset.utilization}%`])]; const url = URL.createObjectURL(new Blob([rows.map(row => row.join(",")).join("\n")], { type: "text/csv" })); const link = document.createElement("a"); link.href = url; link.download = "assetflow-report.csv"; link.click(); URL.revokeObjectURL(url); };
  return <><section className="section-title report-title"><div><p className="eyebrow">Reports & analytics</p><h2>Operational intelligence</h2><p>Turn lifecycle data into allocation and maintenance decisions.</p></div><button className="primary" onClick={exportCsv}><DownloadSimple /> Export CSV</button></section>
    <div className="report-grid"><section className="panel chart-panel"><div className="panel-head"><div><p className="eyebrow">7-month trend</p><h3>Asset utilization</h3></div><TrendUp /></div><UtilizationPlot assets={data.assets} />{["Engineering", "Facilities", "Field Ops"].map((department, index) => { const value = [84, 68, 57][index]; return <div className="bar-row" key={department}><span>{department}</span><div><i style={{ width: `${value}%` }} /></div><strong>{value}%</strong></div>})}</section>
      <section className="panel frequency-panel"><div className="panel-head"><div><p className="eyebrow">Maintenance</p><h3>Frequency by stage</h3></div></div><div className="frequency-bars">{maintenanceStages.map(stage => { const count = data.maintenance.filter(item => item.status === stage).length; return <span key={stage}><b style={{ height: `${Math.max(16, count * 38)}px` }}><i>{count}</i></b><small>{stage === "In progress" ? "Active" : stage}</small></span>; })}</div></section>
      <section className="panel"><div className="panel-head"><div><p className="eyebrow">Most used</p><h3>High-demand assets</h3></div></div>{used.slice(0, 3).map((asset, index) => <div className="rank-row" key={asset.id}><b>{index + 1}</b><span><strong>{asset.name}</strong><small>{asset.tag} · {asset.department}</small></span><em>{asset.utilization}%</em></div>)}</section>
      <section className="panel"><div className="panel-head"><div><p className="eyebrow">Underused</p><h3>Idle asset watch</h3></div></div>{used.slice(-2).reverse().map(asset => <div className="insight-row" key={asset.id}><span><strong>{asset.name}</strong><small>{asset.tag}</small></span><b>{Math.round((max - asset.utilization) / 2)} days idle</b></div>)}</section>
      <section className="panel"><div className="panel-head"><div><p className="eyebrow">Lifecycle risk</p><h3>Upcoming attention</h3></div></div><div className="risk"><Warning weight="fill" /><span><strong>Forklift AF-0087</strong><small>Service due in 5 days</small></span></div><div className="risk"><Warning weight="fill" /><span><strong>Laptop AF-0020</strong><small>4 years old · nearing retirement</small></span></div></section>
    </div></>;
}

export function Notifications({ data, update }) {
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const activities = useMemo(() => data.activities.filter(activity => (filter === "All" || activity.type === filter.toLowerCase()) && activity.text.toLowerCase().includes(query.toLowerCase())), [data.activities, filter, query]);
  const markRead = id => update(d => { d.activities.find(activity => activity.id === id).read = true; });
  const markAll = () => update(d => d.activities.forEach(activity => { activity.read = true; }));
  const unread = data.activities.filter(activity => !activity.read).length;
  return <section className="panel fill"><div className="section-title"><div><p className="eyebrow">Activity center</p><h2>Notifications</h2><p>A searchable history of changes across the workspace.</p></div><button className="secondary" onClick={markAll} disabled={!unread}><Check /> Mark all read</button></div><label className="search notification-search"><MagnifyingGlass /><input aria-label="Search notifications" placeholder="Search activity history..." value={query} onChange={event => setQuery(event.target.value)} /></label><div className="tabs">{["All", "Asset", "Maintenance", "Booking", "Transfer", "Audit"].map(item => <button className={filter === item ? "active" : ""} onClick={() => setFilter(item)} key={item}>{item}</button>)}</div>{activities.length ? <div className="notification-list">{activities.map((activity, index) => <article className={activity.read ? "read" : ""} key={activity.id}><span className={`notice-icon n-${index % 4}`}><Bell weight="fill" /></span><div><strong>{activity.text}</strong><small>{activity.type} · {activity.time}</small></div><button disabled={activity.read} onClick={() => markRead(activity.id)}>{activity.read ? "Read" : "Mark as read"}</button></article>)}</div> : <EmptyState title="No matching notifications" text="Try another search or activity filter." />}</section>;
}
