import { MagnifyingGlass, Plus, SlidersHorizontal, X } from "@phosphor-icons/react";
import { useMemo, useState } from "react";

const Badge = ({ children }) => <span className={`badge ${children.toLowerCase().replace(" ", "-")}`}>{children}</span>;

export function Organization({ data, update }) {
  const [tab, setTab] = useState("Departments");
  const add = () => {
    const name = prompt(`New ${tab.slice(0, -1)} name`);
    if (!name) return;
    if (tab === "Departments") update(d => d.departments.push({ id: Date.now(), name, head: "Unassigned", parent: "—", status: "Active" }), `${name} department created`, { path: "/api/departments", body: { name } });
    if (tab === "Employees") update(d => d.employees.push(name), `${name} added as an employee`);
  };
  return <section className="panel fill">
    <div className="section-title"><div><p className="eyebrow">Admin only</p><h2>Organization directory</h2><p>Manage the source data used throughout allocation, audits, and reporting.</p></div><button className="primary" onClick={add}><Plus /> Add {tab.slice(0, -1)}</button></div>
    <div className="tabs">{["Departments", "Categories", "Employees"].map(x => <button className={tab === x ? "active" : ""} onClick={() => setTab(x)} key={x}>{x}</button>)}</div>
    {tab === "Departments" && <div className="table-wrap"><table><thead><tr><th>Department</th><th>Head</th><th>Parent department</th><th>Status</th></tr></thead><tbody>{data.departments.map(d => <tr key={d.id}><td><strong>{d.name}</strong></td><td>{d.head}</td><td>{d.parent}</td><td><Badge>{d.status}</Badge></td></tr>)}</tbody></table></div>}
    {tab === "Categories" && <div className="category-grid">{["Electronics", "Furniture", "Machinery", "Vehicles"].map((x, i) => <article key={x}><span>{String(i + 1).padStart(2, "0")}</span><strong>{x}</strong><small>{data.assets.filter(a => a.category === x).length} registered assets</small></article>)}</div>}
    {tab === "Employees" && <div className="people-grid">{data.employees.map((x, i) => <article key={x}><div className="avatar">{x.split(" ").map(n => n[0]).join("")}</div><span><strong>{x}</strong><small>{data.departments[i % data.departments.length].name}</small></span></article>)}</div>}
    <p className="helper">Changes here update the department, category, and employee options across AssetFlow.</p>
  </section>;
}

function AssetModal({ close, update }) {
  const [form, setForm] = useState({ tag: `AF-${String(Date.now()).slice(-4)}`, name: "", category: "Electronics", status: "Available", location: "Bengaluru", serial: "", department: "Engineering", condition: "Good", assignedTo: "", utilization: 0 });
  const save = e => { e.preventDefault(); update(d => d.assets.unshift({ ...form, id: Date.now() }), `${form.name} registered as ${form.tag}`, { path: "/api/assets", body: form }); close(); };
  return <div className="modal-backdrop" onMouseDown={close}><form className="modal" onSubmit={save} onMouseDown={e => e.stopPropagation()}><div className="modal-head"><div><p className="eyebrow">Asset directory</p><h2>Register new asset</h2></div><button type="button" className="icon" aria-label="Close dialog" onClick={close}><X /></button></div>
    <div className="form-grid"><label>Asset tag<input value={form.tag} onChange={e => setForm({ ...form, tag: e.target.value })} /></label><label>Serial number<input required value={form.serial} onChange={e => setForm({ ...form, serial: e.target.value })} placeholder="Serial or QR value" /></label><label className="span-2">Asset name<input required autoFocus value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. MacBook Pro 14" /></label><label>Category<select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>{["Electronics", "Furniture", "Machinery", "Vehicles"].map(x => <option key={x}>{x}</option>)}</select></label><label>Location<input value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} /></label><label>Department<select value={form.department} onChange={e => setForm({ ...form, department: e.target.value })}>{["Engineering", "Facilities", "Field Ops"].map(x => <option key={x}>{x}</option>)}</select></label><label>Condition<select value={form.condition} onChange={e => setForm({ ...form, condition: e.target.value })}>{["Good", "Fair", "Damaged"].map(x => <option key={x}>{x}</option>)}</select></label></div>
    <div className="modal-actions"><button type="button" onClick={close}>Cancel</button><button className="primary">Register asset</button></div></form></div>;
}

export function Assets({ data, update }) {
  const [q, setQ] = useState(""); const [status, setStatus] = useState("All"); const [modal, setModal] = useState(false);
  const assets = useMemo(() => data.assets.filter(a => (status === "All" || a.status === status) && `${a.tag} ${a.name} ${a.serial}`.toLowerCase().includes(q.toLowerCase())), [data.assets, q, status]);
  return <section className="panel fill"><div className="section-title"><div><p className="eyebrow">Asset directory</p><h2>Registered assets</h2><p>A single source of truth for every physical resource.</p></div><button className="primary" onClick={() => setModal(true)}><Plus /> Register asset</button></div>
    <div className="toolbar"><label className="search"><MagnifyingGlass /><input placeholder="Search by tag, serial, or asset name..." value={q} onChange={e => setQ(e.target.value)} /></label><label className="filter"><SlidersHorizontal /><select value={status} onChange={e => setStatus(e.target.value)}>{["All", "Available", "Allocated", "Maintenance"].map(x => <option key={x}>{x}</option>)}</select></label></div>
    <div className="table-wrap"><table><thead><tr><th>Asset</th><th>Category</th><th>Status</th><th>Department</th><th>Location</th><th>Condition</th></tr></thead><tbody>{assets.map(a => <tr key={a.id}><td><span className="asset-cell"><b>{a.name[0]}</b><span><strong>{a.name}</strong><small>{a.tag} · {a.serial}</small></span></span></td><td>{a.category}</td><td><Badge>{a.status}</Badge></td><td>{a.department}</td><td>{a.location}</td><td>{a.condition}</td></tr>)}</tbody></table></div>
    <div className="table-footer"><span>Showing {assets.length} of {data.assets.length} assets</span><span>Updated just now</span></div>{modal && <AssetModal close={() => setModal(false)} update={update} />}
  </section>;
}
