import { ArrowClockwise, CheckCircle, Cloud, Database as DatabaseIcon, HardDrives, LockKey, Pulse, Stack, Table } from "@phosphor-icons/react";
import { useCallback, useEffect, useState } from "react";

const fallback = { provider: "PostgreSQL", mode: "checking", database: "assetflow", version: "—", size: "—", tables: 0, indexes: 0, constraints: 0, extensions: [], records: [], changes: [], protections: [] };

export function DatabaseCenter() {
  const [status, setStatus] = useState(fallback);
  const [state, setState] = useState("loading");
  const load = useCallback(() => { setState("loading"); fetch("/api/database/status").then(response => response.ok ? response.json() : Promise.reject()).then(result => { setStatus(result); setState("ready"); }).catch(() => setState("error")); }, []);
  useEffect(load, [load]);
  const metrics = [["Tables", status.tables, Table], ["Indexes", status.indexes, Stack], ["Constraints", status.constraints, LockKey], ["Database size", status.size, HardDrives]];
  return <>
    <section className="section-title database-title"><div><p className="eyebrow">Database control center</p><h2>PostgreSQL, made visible.</h2><p>Live evidence of relational integrity, conflict prevention, lifecycle history, and deployment portability.</p></div><button className="secondary" onClick={load} disabled={state === "loading"}><ArrowClockwise className={state === "loading" ? "spin" : ""} /> Refresh telemetry</button></section>
    {state === "error" ? <p className="error">Database telemetry is unavailable. Run the latest schema setup and refresh this page.</p> : <>
      <section className="database-banner panel"><div className="database-provider"><span><DatabaseIcon weight="fill" /></span><div><small>{status.mode === "local" ? "Local infrastructure" : "Cloud deployment"}</small><strong>{status.provider} PostgreSQL</strong><p>{status.database} · PostgreSQL {status.version}</p></div></div><span className="database-live"><Pulse weight="fill" />{state === "loading" ? "Checking" : "Live connection"}</span></section>
      <section className="database-metrics">{metrics.map(([label, value, Icon]) => <article className="panel" key={label}><Icon weight="duotone" /><span><small>{label}</small><strong>{value}</strong></span></article>)}</section>
      <div className="database-grid">
        <section className="panel database-records"><div className="panel-head"><div><p className="eyebrow">Relational coverage</p><h3>Live row inventory</h3></div><span className="count">{status.records.reduce((sum, item) => sum + item.value, 0)} records</span></div>{status.records.map(item => <div className="database-row" key={item.label}><span>{item.label}</span><b>{item.value}</b></div>)}</section>
        <section className="panel database-protection"><div className="panel-head"><div><p className="eyebrow">Database-enforced</p><h3>Integrity protections</h3></div><LockKey /></div>{status.protections.map(item => <div className="protection-row" key={item}><CheckCircle weight="fill" /><span>{item}</span></div>)}<div className="extension-list"><small>Active extensions</small>{status.extensions.map(item => <b key={item}>{item}</b>)}</div></section>
        <section className="panel database-history"><div className="panel-head"><div><p className="eyebrow">Trigger-generated</p><h3>Recent data changes</h3></div><span className="count">Immutable trail</span></div><div className="table-wrap"><table><thead><tr><th>Time</th><th>Table</th><th>Operation</th><th>Record</th></tr></thead><tbody>{status.changes.length ? status.changes.map(change => <tr key={change.id}><td>{change.time}</td><td><strong>{change.table}</strong></td><td><span className={`db-operation ${change.operation.toLowerCase()}`}>{change.operation}</span></td><td>{change.record}</td></tr>) : <tr><td colSpan="4">New database changes will appear here automatically.</td></tr>}</tbody></table></div></section>
      </div>
      <section className="database-portability panel"><Cloud weight="duotone" /><div><strong>One schema, two deployment modes</strong><p>Use a local PostgreSQL URL during judging or a pooled Neon/Supabase PostgreSQL URL on Vercel. No application code or schema changes are required.</p></div><span>DATABASE_URL</span></section>
    </>}
  </>;
}
