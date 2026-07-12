import crypto from "node:crypto";
import { attachDatabasePool } from "@vercel/functions";
import dotenv from "dotenv";
import express from "express";
import pg from "pg";

dotenv.config({ path: ".env.local" });
dotenv.config();

const app = express();
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: process.env.VERCEL ? 3 : 10, idleTimeoutMillis: 10_000 });
if (process.env.VERCEL) attachDatabasePool(db);
const port = process.env.PORT || 4000;
app.use(express.json());

const databaseProfile = () => {
  let host = "localhost";
  try { host = new URL(process.env.DATABASE_URL).hostname; } catch {}
  const provider = process.env.DATABASE_PROVIDER || (host.includes("neon.tech") ? "Neon" : host.includes("supabase") ? "Supabase" : ["localhost", "127.0.0.1"].includes(host) ? "Local" : "Hosted PostgreSQL");
  return { provider, mode: provider.toLowerCase() === "local" ? "local" : "cloud" };
};

const activity = (client, type, text) => client.query("INSERT INTO activities(type, text) VALUES($1,$2)", [type, text]);
const mapAssets = rows => rows.map(({ assigned_to, ...a }) => ({ ...a, assignedTo: assigned_to }));
const sessionCookie = "assetflow_session";
const cookie = req => Object.fromEntries((req.headers.cookie || "").split("; ").filter(Boolean).map(item => { const at = item.indexOf("="); return [item.slice(0, at), decodeURIComponent(item.slice(at + 1))]; }));
const digest = token => crypto.createHash("sha256").update(token).digest("hex");
const userQuery = `SELECT users.id, users.email, users.role, employees.name, departments.name department
  FROM users JOIN employees ON employees.id=users.employee_id
  LEFT JOIN departments ON departments.id=employees.department_id`;
const startSession = async (userId, res) => {
  const token = crypto.randomBytes(32).toString("base64url");
  await db.query("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES($1,$2,NOW()+interval '12 hours')", [digest(token), userId]);
  res.setHeader("Set-Cookie", `${sessionCookie}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=43200${process.env.NODE_ENV === "production" ? "; Secure" : ""}`);
};
const requireAuth = async (req, res, next) => { try {
  const token = cookie(req)[sessionCookie];
  if (!token) return res.status(401).json({ error: "Authentication required" });
  const result = await db.query(`${userQuery} JOIN sessions ON sessions.user_id=users.id WHERE sessions.token_hash=$1 AND sessions.expires_at>NOW() AND users.active`, [digest(token)]);
  if (!result.rows[0]) return res.status(401).json({ error: "Session expired" });
  req.user = result.rows[0]; next();
} catch (error) { next(error); } };
const allow = (...roles) => (req, res, next) => roles.includes(req.user.role) ? next() : res.status(403).json({ error: "You do not have permission for this action" });

app.get("/api/health", async (_, res, next) => { const started = performance.now(); try { await db.query("SELECT 1"); res.json({ status: "ok", database: "postgresql", ...databaseProfile(), latencyMs: Math.round(performance.now() - started) }); } catch (e) { next(e); } });

app.post("/api/auth/login", async (req, res, next) => { try {
  const { email = "", password = "" } = req.body;
  const result = await db.query(`${userQuery} WHERE LOWER(users.email)=LOWER($1) AND users.active AND users.password_hash=crypt($2,users.password_hash)`, [email.trim(), password]);
  if (!result.rows[0]) return res.status(401).json({ error: "Invalid email or password" });
  await startSession(result.rows[0].id, res); res.json({ user: result.rows[0] });
} catch (error) { next(error); } });

app.post("/api/auth/signup", async (req, res, next) => { const client = await db.connect(); try {
  const { name = "", email = "", password = "" } = req.body;
  if (name.trim().length < 2 || !email.includes("@") || password.length < 8) return res.status(400).json({ error: "Enter a valid name, email, and password of at least 8 characters" });
  await client.query("BEGIN");
  const employee = await client.query("INSERT INTO employees(name,email,department_id) VALUES($1,LOWER($2),(SELECT id FROM departments ORDER BY id LIMIT 1)) RETURNING id,name,email", [name.trim(), email.trim()]);
  const account = await client.query("INSERT INTO users(employee_id,email,password_hash,role) VALUES($1,LOWER($2),crypt($3,gen_salt('bf')),'Employee') RETURNING id,email,role", [employee.rows[0].id, email.trim(), password]);
  await activity(client, "organization", `${name.trim()} joined as an employee`); await client.query("COMMIT");
  await startSession(account.rows[0].id, res); res.status(201).json({ user: { ...account.rows[0], name: employee.rows[0].name, department: null } });
} catch (error) { await client.query("ROLLBACK"); if (error.code === "23505") return res.status(409).json({ error: "An account already exists for this email" }); next(error); } finally { client.release(); } });

app.get("/api/auth/session", requireAuth, (req, res) => res.json({ user: req.user }));
app.post("/api/auth/logout", requireAuth, async (req, res, next) => { try { const token = cookie(req)[sessionCookie]; await db.query("DELETE FROM sessions WHERE token_hash=$1", [digest(token)]); res.setHeader("Set-Cookie", `${sessionCookie}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`); res.status(204).end(); } catch (error) { next(error); } });

app.use("/api", requireAuth);

app.get("/api/bootstrap", async (_, res, next) => { try {
  const [departments, employees, categories, assets, bookings, maintenance, audit, transfers, activities] = await Promise.all([
    db.query("SELECT * FROM departments ORDER BY id"), db.query(`SELECT employees.id, employees.name, employees.email, departments.name department, users.id "userId", COALESCE(users.role,'Employee') role FROM employees LEFT JOIN departments ON departments.id=employees.department_id LEFT JOIN users ON users.employee_id=employees.id ORDER BY employees.id`), db.query("SELECT name FROM categories ORDER BY id"), db.query("SELECT * FROM assets ORDER BY id"),
    db.query("SELECT id, resource, to_char(starts_at,'YYYY-MM-DD') date, to_char(starts_at,'HH24:MI') start, to_char(ends_at,'HH24:MI') end, team FROM bookings ORDER BY starts_at"),
    db.query("SELECT id, asset_tag asset, title, status, tech FROM maintenance ORDER BY id"),
    db.query("SELECT id, asset_tag tag, asset_name asset, expected, result FROM audit_items ORDER BY id"),
    db.query("SELECT id, asset_tag asset, from_employee \"from\", to_employee \"to\", reason, status FROM transfers ORDER BY id DESC"),
    db.query("SELECT id, type, text, CASE WHEN created_at > now() - interval '1 minute' THEN 'Just now' ELSE to_char(created_at,'DD Mon, HH24:MI') END time FROM activities ORDER BY id DESC"),
  ]);
  res.json({ departments: departments.rows, employees: employees.rows.map(x => x.name), employeeDirectory: employees.rows, categories: categories.rows.map(x => x.name), assets: mapAssets(assets.rows), bookings: bookings.rows, maintenance: maintenance.rows, audit: audit.rows, transfers: transfers.rows, activities: activities.rows });
} catch (e) { next(e); } });

app.get("/api/database/status", allow("Admin", "Asset Manager"), async (_, res, next) => { try {
  const [overview, extensions, records, changes] = await Promise.all([
    db.query(`SELECT current_database() database, current_setting('server_version') version,
      pg_size_pretty(pg_database_size(current_database())) size,
      (SELECT count(*)::int FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE') tables,
      (SELECT count(*)::int FROM pg_indexes WHERE schemaname='public') indexes,
      (SELECT count(*)::int FROM information_schema.table_constraints WHERE table_schema='public') constraints`),
    db.query("SELECT extname name FROM pg_extension WHERE extname IN ('pgcrypto','btree_gist') ORDER BY extname"),
    db.query(`SELECT 'Assets' label, count(*)::int value FROM assets UNION ALL
      SELECT 'Employees', count(*)::int FROM employees UNION ALL
      SELECT 'Bookings', count(*)::int FROM bookings UNION ALL
      SELECT 'Maintenance', count(*)::int FROM maintenance UNION ALL
      SELECT 'Audit items', count(*)::int FROM audit_items UNION ALL
      SELECT 'Activity events', count(*)::int FROM activities`),
    db.query("SELECT id, table_name table, operation, record_key record, to_char(changed_at,'DD Mon, HH24:MI:SS') time FROM data_changes ORDER BY id DESC LIMIT 8"),
  ]);
  res.json({ ...databaseProfile(), ...overview.rows[0], extensions: extensions.rows.map(row => row.name), records: records.rows, changes: changes.rows,
    protections: ["Row-locked asset allocations", "Exclusion-based booking conflicts", "Trigger-generated change history", "Role-constrained sessions"] });
} catch (error) { next(error); } });

app.post("/api/departments", allow("Admin"), async (req, res, next) => { try { const { name } = req.body; const row = await db.query("INSERT INTO departments(name) VALUES($1) RETURNING *", [name]); await activity(db, "organization", `${name} department created`); res.status(201).json(row.rows[0]); } catch (e) { next(e); } });

app.post("/api/categories", allow("Admin"), async (req, res, next) => { try { const { name } = req.body; const row = await db.query("INSERT INTO categories(name) VALUES($1) RETURNING *", [name]); await activity(db, "organization", `${name} category created`); res.status(201).json(row.rows[0]); } catch (e) { next(e); } });

app.post("/api/employees", allow("Admin"), async (req, res, next) => { try { const { name, department } = req.body; const row = await db.query("INSERT INTO employees(name, department_id) SELECT $1, id FROM departments WHERE name=$2 RETURNING *", [name, department]); await activity(db, "organization", `${name} added to ${department}`); res.status(201).json(row.rows[0]); } catch (e) { next(e); } });

app.patch("/api/users/:id/role", allow("Admin"), async (req, res, next) => { try {
  const roles = ["Admin", "Asset Manager", "Department Head", "Employee"];
  if (!roles.includes(req.body.role)) return res.status(400).json({ error: "Invalid role" });
  if (+req.params.id === req.user.id) return res.status(400).json({ error: "Use another admin account to change your own role" });
  const row = await db.query("UPDATE users SET role=$2 WHERE id=$1 RETURNING id,email,role", [req.params.id, req.body.role]);
  if (!row.rows[0]) return res.status(404).json({ error: "Account not found" });
  await activity(db, "organization", `${row.rows[0].email} promoted to ${row.rows[0].role}`); res.json(row.rows[0]);
} catch (error) { next(error); } });

app.post("/api/assets", allow("Admin", "Asset Manager"), async (req, res, next) => { try {
  const a = req.body; const values = [a.tag, a.name, a.category, a.status, a.location, a.assignedTo || null, a.department, a.condition, a.serial, a.utilization || 0];
  const row = await db.query("INSERT INTO assets(tag,name,category,status,location,assigned_to,department,condition,serial,utilization) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *", values);
  await activity(db, "asset", `${a.name} registered as ${a.tag}`); res.status(201).json(mapAssets(row.rows)[0]);
} catch (e) { next(e); } });

app.post("/api/transfers", async (req, res, next) => { try { const t = req.body; const row = await db.query("INSERT INTO transfers(asset_tag,from_employee,to_employee,reason) VALUES($1,$2,$3,$4) RETURNING *", [t.asset, t.from, t.to, t.reason]); await activity(db, "transfer", `Transfer requested: ${t.asset} from ${t.from} to ${t.to}`); res.status(201).json(row.rows[0]); } catch (e) { next(e); } });

app.post("/api/allocations", allow("Admin", "Asset Manager"), async (req, res, next) => { const client = await db.connect(); try { await client.query("BEGIN"); const { asset, employee } = req.body; const locked = await client.query("SELECT status FROM assets WHERE tag=$1 FOR UPDATE", [asset]); if (locked.rows[0]?.status !== "Available") { await client.query("ROLLBACK"); return res.status(409).json({ error: "Asset is not available for direct allocation" }); } await client.query("UPDATE assets SET status='Allocated', assigned_to=$2, updated_at=NOW() WHERE tag=$1", [asset, employee]); await activity(client, "asset", `${asset} allocated to ${employee}`); await client.query("COMMIT"); res.status(201).json({ ok: true }); } catch (e) { await client.query("ROLLBACK"); next(e); } finally { client.release(); } });

app.post("/api/bookings", async (req, res, next) => { try { const b = req.body; const row = await db.query("INSERT INTO bookings(resource,starts_at,ends_at,team) VALUES($1,$2,$3,$4) RETURNING id", [b.resource, `${b.date} ${b.start}`, `${b.date} ${b.end}`, b.team]); await activity(db, "booking", `${b.resource} booked ${b.start}–${b.end} for ${b.team}`); res.status(201).json(row.rows[0]); } catch (e) { if (e.code === "23P01") return res.status(409).json({ error: "Booking overlaps an existing slot" }); next(e); } });

app.post("/api/maintenance", async (req, res, next) => { try { const { asset, title, tech = "" } = req.body; const row = await db.query("INSERT INTO maintenance(asset_tag,title,status,tech) VALUES($1,$2,'Pending',$3) RETURNING *", [asset, title, tech]); await db.query("UPDATE assets SET status='Maintenance' WHERE tag=$1", [asset]); await activity(db, "maintenance", `Maintenance request raised for ${asset}`); res.status(201).json(row.rows[0]); } catch (e) { next(e); } });

app.patch("/api/maintenance/:id", allow("Admin", "Asset Manager"), async (req, res, next) => { const client = await db.connect(); try { await client.query("BEGIN"); const row = await client.query("UPDATE maintenance SET status=$2 WHERE id=$1 RETURNING *", [req.params.id, req.body.status]); if (row.rows[0]) await client.query("UPDATE assets SET status=$2 WHERE tag=$1", [row.rows[0].asset_tag, req.body.status === "Resolved" ? "Available" : "Maintenance"]); await activity(client, "maintenance", `${row.rows[0]?.asset_tag} maintenance moved to ${req.body.status}`); await client.query("COMMIT"); res.json(row.rows[0]); } catch (e) { await client.query("ROLLBACK"); next(e); } finally { client.release(); } });

app.patch("/api/audit/:id", allow("Admin", "Asset Manager"), async (req, res, next) => { try { const row = await db.query("UPDATE audit_items SET result=$2 WHERE id=$1 RETURNING *", [req.params.id, req.body.result]); if (req.body.result !== "Verified") await activity(db, "audit", `Audit discrepancy flagged for ${row.rows[0]?.asset_tag}: ${req.body.result.toLowerCase()}`); res.json(row.rows[0]); } catch (e) { next(e); } });

app.use((err, _, res, __) => { console.error(err.message); res.status(err.code === "23505" ? 409 : 500).json({ error: err.code === "23505" ? "Record already exists" : "Database operation failed" }); });

if (!process.env.VERCEL) app.listen(port, () => console.log(`AssetFlow API listening on http://localhost:${port}`));

export { db };
export default app;
