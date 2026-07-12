import { ArrowRight, MagnifyingGlass, Package, Plus, SlidersHorizontal } from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import { EmptyState, Modal } from "../../components/ui";

const Badge = ({ children }) => <span className={`badge ${children.toLowerCase().replace(" ", "-")}`}>{children}</span>;

function DirectoryModal({ close, data, tab, update }) {
  const type = tab.slice(0, -1);
  const [form, setForm] = useState({ name: "", department: data.departments[0]?.name || "Engineering" });
  const save = event => {
    event.preventDefault();
    if (tab === "Departments") update(d => d.departments.push({ id: Date.now(), name: form.name, head: "Unassigned", parent: "—", status: "Active" }), `${form.name} department created`, { path: "/api/departments", body: { name: form.name } });
    if (tab === "Categories") update(d => d.categories.push(form.name), `${form.name} category created`, { path: "/api/categories", body: { name: form.name } });
    if (tab === "Employees") update(d => d.employees.push(form.name), `${form.name} added to ${form.department}`, { path: "/api/employees", body: form });
    close();
  };
  return <Modal close={close} eyebrow="Organization setup" title={`Add ${type.toLowerCase()}`}>
    <form onSubmit={save}><div className="form-grid"><label className="span-2">{type} name<input autoFocus required value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} placeholder={tab === "Employees" ? "e.g. Neha Kapoor" : `e.g. ${tab === "Departments" ? "Finance" : "Safety equipment"}`} /></label>{tab === "Employees" && <label className="span-2">Department<select value={form.department} onChange={event => setForm({ ...form, department: event.target.value })}>{data.departments.map(department => <option key={department.id}>{department.name}</option>)}</select></label>}</div><div className="modal-actions"><button type="button" onClick={close}>Cancel</button><button className="primary"><Plus /> Add {type.toLowerCase()}</button></div></form>
  </Modal>;
}

export function Organization({ data, update, user }) {
  const [tab, setTab] = useState("Departments");
  const [adding, setAdding] = useState(false);
  const categories = data.categories || ["Electronics", "Furniture", "Machinery", "Vehicles"];
  const employees = data.employeeDirectory || data.employees.map((name, id) => ({ id, name, role: "Employee", department: "Unassigned" }));
  const setRole = (employee, role) => update(d => { d.employeeDirectory.find(item => item.id === employee.id).role = role; }, `${employee.name} role changed to ${role}`, { path: `/api/users/${employee.userId}/role`, method: "PATCH", body: { role } });
  return <section className="panel fill">
    <div className="section-title"><div><p className="eyebrow">Admin only</p><h2>Organization directory</h2><p>Manage the source data used throughout allocation, audits, and reporting.</p></div><button className="primary" onClick={() => setAdding(true)}><Plus /> Add {tab.slice(0, -1)}</button></div>
    <div className="feature-summary"><span><strong>{data.departments.length}</strong><small>Departments</small></span><span><strong>{categories.length}</strong><small>Categories</small></span><span><strong>{employees.length}</strong><small>People records</small></span><span><strong>{employees.filter(employee => employee.userId).length}</strong><small>Login-enabled</small></span></div>
    <div className="tabs" role="tablist">{["Departments", "Categories", "Employees"].map(item => <button role="tab" aria-selected={tab === item} className={tab === item ? "active" : ""} onClick={() => setTab(item)} key={item}>{item}</button>)}</div>
    {tab === "Departments" && <div className="table-wrap"><table><thead><tr><th>Department</th><th>Head</th><th>Parent department</th><th>Status</th></tr></thead><tbody>{data.departments.map(department => <tr key={department.id}><td><strong>{department.name}</strong></td><td>{department.head}</td><td>{department.parent}</td><td><Badge>{department.status}</Badge></td></tr>)}</tbody></table></div>}
    {tab === "Categories" && <div className="category-grid">{categories.map((category, index) => <article key={category}><span>{String(index + 1).padStart(2, "0")}</span><strong>{category}</strong><small>{data.assets.filter(asset => asset.category === category).length} registered assets</small></article>)}</div>}
    {tab === "Employees" && <div className="people-grid">{employees.map(employee => <article key={employee.id}><div className="avatar">{employee.name.split(" ").map(name => name[0]).join("")}</div><span><strong>{employee.name}</strong><small>{employee.department || "No department"} · {employee.email || "No login"}</small></span><select aria-label={`Role for ${employee.name}`} value={employee.role} disabled={!employee.userId || employee.email === user.email} onChange={event => setRole(employee, event.target.value)}>{["Employee", "Department Head", "Asset Manager", "Admin"].map(role => <option key={role}>{role}</option>)}</select></article>)}</div>}
    <p className="helper">Changes here update the department, category, and employee options across AssetFlow.</p>
    {adding && <DirectoryModal close={() => setAdding(false)} data={data} tab={tab} update={update} />}
  </section>;
}

function AssetModal({ close, data, update }) {
  const categories = data.categories || ["Electronics", "Furniture", "Machinery", "Vehicles"];
  const [form, setForm] = useState({ tag: `AF-${String(Date.now()).slice(-4)}`, name: "", category: categories[0], status: "Available", location: "Bengaluru", serial: "", department: data.departments[0]?.name || "Engineering", condition: "Good", assignedTo: "", utilization: 0 });
  const save = event => { event.preventDefault(); update(d => d.assets.unshift({ ...form, id: Date.now() }), `${form.name} registered as ${form.tag}`, { path: "/api/assets", body: form }); close(); };
  return <Modal close={close} eyebrow="Asset directory" title="Register new asset">
    <form onSubmit={save}><div className="form-grid"><label>Asset tag<input required value={form.tag} onChange={event => setForm({ ...form, tag: event.target.value })} /></label><label>Serial number<input required value={form.serial} onChange={event => setForm({ ...form, serial: event.target.value })} placeholder="Serial or QR value" /></label><label className="span-2">Asset name<input required autoFocus value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} placeholder="e.g. MacBook Pro 14" /></label><label>Category<select value={form.category} onChange={event => setForm({ ...form, category: event.target.value })}>{categories.map(category => <option key={category}>{category}</option>)}</select></label><label>Location<input required value={form.location} onChange={event => setForm({ ...form, location: event.target.value })} /></label><label>Department<select value={form.department} onChange={event => setForm({ ...form, department: event.target.value })}>{data.departments.map(department => <option key={department.id}>{department.name}</option>)}</select></label><label>Condition<select value={form.condition} onChange={event => setForm({ ...form, condition: event.target.value })}>{["Good", "Fair", "Damaged"].map(condition => <option key={condition}>{condition}</option>)}</select></label></div><div className="modal-actions"><button type="button" onClick={close}>Cancel</button><button className="primary"><Package /> Register asset</button></div></form>
  </Modal>;
}

function AssetDetails({ asset, close, go, canManage }) {
  return <Modal close={close} eyebrow={asset.tag} title={asset.name} wide>
    <div className="asset-overview"><div className="asset-hero"><span><Package weight="fill" /></span><div><Badge>{asset.status}</Badge><p>{asset.category} · {asset.condition} condition</p></div></div><dl><div><dt>Serial number</dt><dd>{asset.serial}</dd></div><div><dt>Current location</dt><dd>{asset.location}</dd></div><div><dt>Department</dt><dd>{asset.department}</dd></div><div><dt>Assigned to</dt><dd>{asset.assignedTo || "Asset pool"}</dd></div></dl><div className="utilization"><span><strong>Utilization</strong><b>{asset.utilization}%</b></span><div><i style={{ width: `${asset.utilization}%` }} /></div></div></div>
    <div className="modal-actions"><button type="button" onClick={close}>Close</button>{canManage && <button className="primary" onClick={() => { close(); go("allocation"); }}>Allocate or transfer <ArrowRight /></button>}</div>
  </Modal>;
}

export function Assets({ data, update, go, user }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const [adding, setAdding] = useState(false);
  const [selected, setSelected] = useState(null);
  const canManage = ["Admin", "Asset Manager"].includes(user.role);
  const assets = useMemo(() => data.assets.filter(asset => (status === "All" || asset.status === status) && `${asset.tag} ${asset.name} ${asset.serial} ${asset.department}`.toLowerCase().includes(query.toLowerCase())), [data.assets, query, status]);
  const average = data.assets.length ? Math.round(data.assets.reduce((sum, asset) => sum + asset.utilization, 0) / data.assets.length) : 0;
  return <section className="panel fill"><div className="section-title"><div><p className="eyebrow">Asset directory</p><h2>Registered assets</h2><p>A single source of truth for every physical resource.</p></div>{canManage && <button className="primary" onClick={() => setAdding(true)}><Plus /> Register asset</button>}</div>
    <div className="feature-summary"><span><strong>{data.assets.length}</strong><small>Total assets</small></span><span><strong>{data.assets.filter(asset => asset.status === "Available").length}</strong><small>Available</small></span><span><strong>{data.assets.filter(asset => asset.status === "Maintenance").length}</strong><small>In maintenance</small></span><span><strong>{average}%</strong><small>Average utilization</small></span></div>
    <div className="toolbar"><label className="search"><MagnifyingGlass /><input aria-label="Search assets" placeholder="Search by tag, serial, asset, or department..." value={query} onChange={event => setQuery(event.target.value)} /></label><label className="filter"><SlidersHorizontal /><select aria-label="Filter by status" value={status} onChange={event => setStatus(event.target.value)}>{["All", "Available", "Allocated", "Maintenance", "Retired"].map(item => <option key={item}>{item}</option>)}</select></label></div>
    {assets.length ? <div className="table-wrap"><table><thead><tr><th>Asset</th><th>Category</th><th>Status</th><th>Department</th><th>Location</th><th>Condition</th></tr></thead><tbody>{assets.map(asset => <tr className="clickable-row" key={asset.id} tabIndex="0" onClick={() => setSelected(asset)} onKeyDown={event => event.key === "Enter" && setSelected(asset)}><td><span className="asset-cell"><b>{asset.name[0]}</b><span><strong>{asset.name}</strong><small>{asset.tag} · {asset.serial}</small></span></span></td><td>{asset.category}</td><td><Badge>{asset.status}</Badge></td><td>{asset.department}</td><td>{asset.location}</td><td>{asset.condition}</td></tr>)}</tbody></table></div> : <EmptyState title="No matching assets" />}
    <div className="table-footer"><span>Showing {assets.length} of {data.assets.length} assets</span><span>Select an asset to view its record</span></div>
    {adding && <AssetModal close={() => setAdding(false)} data={data} update={update} />}{selected && <AssetDetails asset={selected} close={() => setSelected(null)} go={go} canManage={canManage} />}
  </section>;
}
