CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS departments (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  head TEXT NOT NULL DEFAULT 'Unassigned',
  parent TEXT NOT NULL DEFAULT '—',
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive'))
);

CREATE TABLE IF NOT EXISTS employees (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE,
  department_id INT REFERENCES departments(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  employee_id INT UNIQUE REFERENCES employees(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'Employee' CHECK (role IN ('Admin', 'Asset Manager', 'Department Head', 'Employee')),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS assets (
  id SERIAL PRIMARY KEY,
  tag TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Available' CHECK (status IN ('Available', 'Allocated', 'Maintenance', 'Retired')),
  location TEXT NOT NULL,
  assigned_to TEXT,
  department TEXT NOT NULL,
  condition TEXT NOT NULL DEFAULT 'Good',
  serial TEXT UNIQUE NOT NULL,
  utilization INT NOT NULL DEFAULT 0 CHECK (utilization BETWEEN 0 AND 100),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS transfers (
  id SERIAL PRIMARY KEY,
  asset_tag TEXT REFERENCES assets(tag),
  from_employee TEXT,
  to_employee TEXT NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bookings (
  id SERIAL PRIMARY KEY,
  resource TEXT NOT NULL,
  starts_at TIMESTAMP NOT NULL,
  ends_at TIMESTAMP NOT NULL,
  team TEXT NOT NULL,
  CHECK (ends_at > starts_at),
  EXCLUDE USING gist (resource WITH =, tsrange(starts_at, ends_at, '[)') WITH &&)
);

CREATE TABLE IF NOT EXISTS maintenance (
  id SERIAL PRIMARY KEY,
  asset_tag TEXT NOT NULL,
  title TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Pending', 'Approved', 'Technician', 'In progress', 'Resolved')),
  tech TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS audit_items (
  id SERIAL PRIMARY KEY,
  asset_tag TEXT NOT NULL,
  asset_name TEXT NOT NULL,
  expected TEXT NOT NULL,
  result TEXT NOT NULL CHECK (result IN ('Verified', 'Missing', 'Damaged'))
);

CREATE TABLE IF NOT EXISTS activities (
  id SERIAL PRIMARY KEY,
  type TEXT NOT NULL,
  text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS data_changes (
  id BIGSERIAL PRIMARY KEY,
  table_name TEXT NOT NULL,
  operation TEXT NOT NULL CHECK (operation IN ('INSERT', 'UPDATE', 'DELETE')),
  record_key TEXT NOT NULL,
  snapshot JSONB NOT NULL,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS assets_status_department_idx ON assets(status, department);
CREATE INDEX IF NOT EXISTS activities_created_at_idx ON activities(created_at DESC);
CREATE INDEX IF NOT EXISTS data_changes_changed_at_idx ON data_changes(changed_at DESC);
CREATE INDEX IF NOT EXISTS maintenance_status_idx ON maintenance(status);

CREATE OR REPLACE FUNCTION log_data_change() RETURNS TRIGGER AS $$
DECLARE
  record JSONB := CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE to_jsonb(NEW) END;
BEGIN
  INSERT INTO data_changes(table_name, operation, record_key, snapshot)
  VALUES (TG_TABLE_NAME, TG_OP, COALESCE(record->>'tag', record->>'asset_tag', record->>'id', 'unknown'), record);
  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS assets_change_log ON assets;
CREATE TRIGGER assets_change_log AFTER INSERT OR UPDATE OR DELETE ON assets FOR EACH ROW EXECUTE FUNCTION log_data_change();
DROP TRIGGER IF EXISTS bookings_change_log ON bookings;
CREATE TRIGGER bookings_change_log AFTER INSERT OR UPDATE OR DELETE ON bookings FOR EACH ROW EXECUTE FUNCTION log_data_change();
DROP TRIGGER IF EXISTS transfers_change_log ON transfers;
CREATE TRIGGER transfers_change_log AFTER INSERT OR UPDATE OR DELETE ON transfers FOR EACH ROW EXECUTE FUNCTION log_data_change();
DROP TRIGGER IF EXISTS maintenance_change_log ON maintenance;
CREATE TRIGGER maintenance_change_log AFTER INSERT OR UPDATE OR DELETE ON maintenance FOR EACH ROW EXECUTE FUNCTION log_data_change();
DROP TRIGGER IF EXISTS audit_change_log ON audit_items;
CREATE TRIGGER audit_change_log AFTER INSERT OR UPDATE OR DELETE ON audit_items FOR EACH ROW EXECUTE FUNCTION log_data_change();

INSERT INTO data_changes(table_name, operation, record_key, snapshot)
SELECT 'assets', 'INSERT', tag, to_jsonb(assets) FROM assets
WHERE NOT EXISTS (SELECT 1 FROM data_changes);

CREATE OR REPLACE VIEW asset_operational_summary AS
SELECT status, department, count(*)::int asset_count, round(avg(utilization), 1) average_utilization
FROM assets GROUP BY status, department;
