import { Bell, CheckCircle, ClipboardText, DownloadSimple, TrendUp, Warning, Wrench } from "@phosphor-icons/react";
import { useMemo, useState } from "react";

const stages = ["Pending", "Approved", "Technician", "In progress", "Resolved"];
const next = status => stages[Math.min(stages.indexOf(status) + 1, stages.length - 1)];

export function Maintenance({ data, update }) {
  const raise = () => { const title = prompt("Describe the maintenance issue"); if (!title) return; update(d => d.maintenance.unshift({ id: Date.now(), asset: "Unassigned", title, status: "Pending", tech: "" }), `New maintenance request: ${title}`); };
  const move = item => update(d => {
    const request = d.maintenance.find(x => x.id === item.id); request.status = next(request.status);
    const asset = d.assets.find(x => x.tag === item.asset);
    if (asset) asset.status = request.status === "Resolved" ? "Available" : "Maintenance";
  }, `${item.asset} maintenance moved to ${next(item.status)}`, { path: `/api/maintenance/${item.id}`, method: "PATCH", body: { status: next(item.status) } });
  return <section className="panel fill"><div className="section-title"><div><p className="eyebrow">Approval workflow</p><h2>Maintenance board</h2><p>Approve work, assign technicians, and return healthy assets to service.</p></div><button className="primary" onClick={raise}><Wrench /> Raise request</button></div><div className="kanban">{stages.map(stage => <section key={stage}><header><span>{stage}</span><b>{data.maintenance.filter(x => x.status === stage).length}</b></header>{data.maintenance.filter(x => x.status === stage).map(item => <article className={stage === "Resolved" ? "resolved" : ""} key={item.id}><small>{item.asset}</small><strong>{item.title}</strong>{item.tech && <p>Technician · {item.tech}</p>}<footer><span>{stage}</span>{stage !== "Resolved" && <button onClick={() => move(item)}>Move forward</button>}</footer></article>)}</section>)}</div><p className="helper">Approving work moves the asset under maintenance. Resolving it returns the asset to available inventory.</p></section>;
}

export function Audit({ data, update }) {
  const [closed, setClosed] = useState(false); const discrepancies = data.audit.filter(x => x.result !== "Verified").length;
  const setResult = (id, result) => update(d => { d.audit.find(x => x.id === id).result = result; }, result !== "Verified" ? `Audit discrepancy flagged for ${data.audit.find(x => x.id === id).tag}: ${result.toLowerCase()}` : null, { path: `/api/audit/${id}`, method: "PATCH", body: { result } });
  return <section className="panel fill"><div className="section-title"><div><p className="eyebrow">Q3 audit · Engineering</p><h2>Physical verification</h2><p>1–15 July · Auditors: A. Rao and S. Iqbal</p></div><button className="primary" onClick={() => setClosed(true)} disabled={closed}><ClipboardText />{closed ? "Audit closed" : "Close audit cycle"}</button></div>
    <div className="audit-summary"><span><strong>{data.audit.length}</strong><small>Expected assets</small></span><span><strong>{data.audit.filter(x => x.result === "Verified").length}</strong><small>Verified</small></span><span className="danger"><strong>{discrepancies}</strong><small>Discrepancies</small></span><span><strong>{Math.round(data.audit.filter(x => x.result === "Verified").length / data.audit.length * 100)}%</strong><small>Completion</small></span></div>
    <div className="table-wrap"><table><thead><tr><th>Asset</th><th>Expected location</th><th>Verification result</th></tr></thead><tbody>{data.audit.map(item => <tr key={item.id}><td><span className="asset-cell"><b>{item.asset[0]}</b><span><strong>{item.asset}</strong><small>{item.tag}</small></span></span></td><td>{item.expected}</td><td><div className="segmented">{["Verified", "Missing", "Damaged"].map(x => <button className={item.result === x ? x.toLowerCase() : ""} key={x} onClick={() => setResult(item.id, x)}>{x}</button>)}</div></td></tr>)}</tbody></table></div>{discrepancies > 0 && <p className="warning-banner"><Warning weight="fill" /><span><strong>{discrepancies} assets flagged</strong>A discrepancy report has been generated automatically.</span></p>}</section>;
}

export function Reports({ data }) {
  const used = [...data.assets].sort((a, b) => b.utilization - a.utilization); const max = Math.max(...data.assets.map(a => a.utilization));
  const exportCsv = () => { const rows = [["Tag", "Asset", "Department", "Status", "Utilization"], ...data.assets.map(a => [a.tag, a.name, a.department, a.status, `${a.utilization}%`])]; const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([rows.map(x => x.join(",")).join("\n")], { type: "text/csv" })); a.download = "assetflow-report.csv"; a.click(); };
  return <><section className="section-title report-title"><div><p className="eyebrow">Reports & analytics</p><h2>Operational intelligence</h2><p>Turn lifecycle data into allocation and maintenance decisions.</p></div><button className="primary" onClick={exportCsv}><DownloadSimple /> Export CSV</button></section>
    <div className="report-grid"><section className="panel chart-panel"><div className="panel-head"><div><p className="eyebrow">Department view</p><h3>Asset utilization</h3></div><TrendUp /></div>{["Engineering", "Facilities", "Field Ops"].map((dept, i) => { const value = [84, 68, 57][i]; return <div className="bar-row" key={dept}><span>{dept}</span><div><i style={{ width: `${value}%` }} /></div><strong>{value}%</strong></div>})}</section>
      <section className="panel"><div className="panel-head"><div><p className="eyebrow">Most used</p><h3>High-demand assets</h3></div></div>{used.slice(0, 3).map((a, i) => <div className="rank-row" key={a.id}><b>{i + 1}</b><span><strong>{a.name}</strong><small>{a.tag} · {a.department}</small></span><em>{a.utilization}%</em></div>)}</section>
      <section className="panel"><div className="panel-head"><div><p className="eyebrow">Underused</p><h3>Idle asset watch</h3></div></div>{used.slice(-2).reverse().map(a => <div className="insight-row" key={a.id}><span><strong>{a.name}</strong><small>{a.tag}</small></span><b>{Math.round((max - a.utilization) / 2)} days idle</b></div>)}</section>
      <section className="panel"><div className="panel-head"><div><p className="eyebrow">Lifecycle risk</p><h3>Upcoming attention</h3></div></div><div className="risk"><Warning weight="fill" /><span><strong>Forklift AF-0087</strong><small>Service due in 5 days</small></span></div><div className="risk"><Warning weight="fill" /><span><strong>Laptop AF-0020</strong><small>4 years old · nearing retirement</small></span></div></section>
    </div></>;
}

export function Notifications({ data }) {
  const [filter, setFilter] = useState("All"); const activities = useMemo(() => data.activities.filter(a => filter === "All" || a.type === filter.toLowerCase()), [data.activities, filter]);
  return <section className="panel fill"><div className="section-title"><div><p className="eyebrow">Activity center</p><h2>Notifications</h2><p>A searchable history of changes across the workspace.</p></div><span className="count">{data.activities.length} updates</span></div><div className="tabs">{["All", "Asset", "Maintenance", "Booking", "Audit"].map(x => <button className={filter === x ? "active" : ""} onClick={() => setFilter(x)} key={x}>{x}</button>)}</div><div className="notification-list">{activities.map((a, i) => <article key={a.id}><span className={`notice-icon n-${i % 4}`}><Bell weight="fill" /></span><div><strong>{a.text}</strong><small>{a.type} · {a.time}</small></div><button>Mark as read</button></article>)}</div></section>;
}
