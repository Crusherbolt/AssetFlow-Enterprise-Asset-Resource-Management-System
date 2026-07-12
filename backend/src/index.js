import { config } from "dotenv";
import express from "express";
import pg from "pg";
<<<<<<< HEAD

config({ path: ".env.local" });
=======
>>>>>>> 879c6348dc5cd655b3338224c237418fcb119c14

const app = express();
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const port = process.env.PORT || 4000;
app.use(express.json());

const activity = (client, type, text) => client.query("INSERT INTO activities(type, text) VALUES($1,$2)", [type, text]);
const mapAssets = rows => rows.map(({ assigned_to, ...a }) => ({ ...a, assignedTo: assigned_to }));

app.get("/api/health", async (_, res, next) => { try { await db.query("SELECT 1"); res.json({ status: "ok", database: "postgresql" }); } catch (e) { next(e); } });

app.get("/api/bootstrap", async (_, res, next) => { try {
  const [departments, employees, categories, assets, bookings, maintenance, audit, transfers, activities] = await Promise.all([
    db.query("SELECT * FROM departments ORDER BY id"), db.query("SELECT name FROM employees ORDER BY id"), db.query("SELECT name FROM categories ORDER BY id"), db.query("SELECT * FROM assets ORDER BY id"),
    db.query("SELECT id, resource, to_char(starts_at,'YYYY-MM-DD') date, to_char(starts_at,'HH24:MI') start, to_char(ends_at,'HH24:MI') end, team FROM bookings ORDER BY starts_at"),
    db.query("SELECT id, asset_tag asset, title, status, tech FROM maintenance ORDER BY id"),
    db.query("SELECT id, asset_tag tag, asset_name asset, expected, result FROM audit_items ORDER BY id"),
    db.query("SELECT id, asset_tag asset, from_employee \"from\", to_employee \"to\", reason, status FROM transfers ORDER BY id DESC"),
    db.query("SELECT id, type, text, CASE WHEN created_at > now() - interval '1 minute' THEN 'Just now' ELSE to_char(created_at,'DD Mon, HH24:MI') END time FROM activities ORDER BY id DESC"),
  ]);
  res.json({ departments: departments.rows, employees: employees.rows.map(x => x.name), categories: categories.rows.map(x => x.name), assets: mapAssets(assets.rows), bookings: bookings.rows, maintenance: maintenance.rows, audit: audit.rows, transfers: transfers.rows, activities: activities.rows });
} catch (e) { next(e); } });

app.post("/api/departments", async (req, res, next) => { try { const { name } = req.body; const row = await db.query("INSERT INTO departments(name) VALUES($1) RETURNING *", [name]); await activity(db, "organization", `${name} department created`); res.status(201).json(row.rows[0]); } catch (e) { next(e); } });

app.post("/api/categories", async (req, res, next) => { try { const { name } = req.body; const row = await db.query("INSERT INTO categories(name) VALUES($1) RETURNING *", [name]); await activity(db, "organization", `${name} category created`); res.status(201).json(row.rows[0]); } catch (e) { next(e); } });

app.post("/api/employees", async (req, res, next) => { try { const { name, department } = req.body; const row = await db.query("INSERT INTO employees(name, department_id) SELECT $1, id FROM departments WHERE name=$2 RETURNING *", [name, department]); await activity(db, "organization", `${name} added to ${department}`); res.status(201).json(row.rows[0]); } catch (e) { next(e); } });

app.post("/api/assets", async (req, res, next) => { try {
  const a = req.body; const values = [a.tag, a.name, a.category, a.status, a.location, a.assignedTo || null, a.department, a.condition, a.serial, a.utilization || 0];
  const row = await db.query("INSERT INTO assets(tag,name,category,status,location,assigned_to,department,condition,serial,utilization) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *", values);
  await activity(db, "asset", `${a.name} registered as ${a.tag}`); res.status(201).json(mapAssets(row.rows)[0]);
} catch (e) { next(e); } });

app.post("/api/transfers", async (req, res, next) => { try { const t = req.body; const row = await db.query("INSERT INTO transfers(asset_tag,from_employee,to_employee,reason) VALUES($1,$2,$3,$4) RETURNING *", [t.asset, t.from, t.to, t.reason]); await activity(db, "transfer", `Transfer requested: ${t.asset} from ${t.from} to ${t.to}`); res.status(201).json(row.rows[0]); } catch (e) { next(e); } });

app.post("/api/allocations", async (req, res, next) => { const client = await db.connect(); try { await client.query("BEGIN"); const { asset, employee } = req.body; const locked = await client.query("SELECT status FROM assets WHERE tag=$1 FOR UPDATE", [asset]); if (locked.rows[0]?.status !== "Available") { await client.query("ROLLBACK"); return res.status(409).json({ error: "Asset is not available for direct allocation" }); } await client.query("UPDATE assets SET status='Allocated', assigned_to=$2, updated_at=NOW() WHERE tag=$1", [asset, employee]); await activity(client, "asset", `${asset} allocated to ${employee}`); await client.query("COMMIT"); res.status(201).json({ ok: true }); } catch (e) { await client.query("ROLLBACK"); next(e); } finally { client.release(); } });

app.post("/api/bookings", async (req, res, next) => { try { const b = req.body; const row = await db.query("INSERT INTO bookings(resource,starts_at,ends_at,team) VALUES($1,$2,$3,$4) RETURNING id", [b.resource, `${b.date} ${b.start}`, `${b.date} ${b.end}`, b.team]); await activity(db, "booking", `${b.resource} booked ${b.start}–${b.end} for ${b.team}`); res.status(201).json(row.rows[0]); } catch (e) { if (e.constraint?.includes("exclude")) return res.status(409).json({ error: "Booking overlaps an existing slot" }); next(e); } });

app.post("/api/maintenance", async (req, res, next) => { try { const { asset, title, tech = "" } = req.body; const row = await db.query("INSERT INTO maintenance(asset_tag,title,status,tech) VALUES($1,$2,'Pending',$3) RETURNING *", [asset, title, tech]); await db.query("UPDATE assets SET status='Maintenance' WHERE tag=$1", [asset]); await activity(db, "maintenance", `Maintenance request raised for ${asset}`); res.status(201).json(row.rows[0]); } catch (e) { next(e); } });

app.patch("/api/maintenance/:id", async (req, res, next) => { const client = await db.connect(); try { await client.query("BEGIN"); const row = await client.query("UPDATE maintenance SET status=$2 WHERE id=$1 RETURNING *", [req.params.id, req.body.status]); if (row.rows[0]) await client.query("UPDATE assets SET status=$2 WHERE tag=$1", [row.rows[0].asset_tag, req.body.status === "Resolved" ? "Available" : "Maintenance"]); await activity(client, "maintenance", `${row.rows[0]?.asset_tag} maintenance moved to ${req.body.status}`); await client.query("COMMIT"); res.json(row.rows[0]); } catch (e) { await client.query("ROLLBACK"); next(e); } finally { client.release(); } });

app.patch("/api/audit/:id", async (req, res, next) => { try { const row = await db.query("UPDATE audit_items SET result=$2 WHERE id=$1 RETURNING *", [req.params.id, req.body.result]); if (req.body.result !== "Verified") await activity(db, "audit", `Audit discrepancy flagged for ${row.rows[0]?.asset_tag}: ${req.body.result.toLowerCase()}`); res.json(row.rows[0]); } catch (e) { next(e); } });

app.use((err, _, res, __) => { console.error(err.message); res.status(err.code === "23505" ? 409 : 500).json({ error: err.code === "23505" ? "Record already exists" : "Database operation failed" }); });
app.listen(port, () => console.log(`AssetFlow API listening on http://localhost:${port}`));
