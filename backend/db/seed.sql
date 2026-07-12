INSERT INTO departments (name, head, parent, status) VALUES
  ('Engineering', 'Aditi Rao', '—', 'Active'), ('Facilities', 'Rohan Mehta', '—', 'Active'),
  ('Field Ops (East)', 'Sana Iqbal', 'Field Ops', 'Inactive') ON CONFLICT (name) DO NOTHING;

INSERT INTO employees (name, email, department_id) VALUES
  ('System Admin', 'admin@assetflow.com', 1),
  ('Priya Shah', 'priya@assetflow.local', 1), ('Arjun Nair', 'arjun@assetflow.local', 1),
  ('Aditi Rao', 'aditi@assetflow.local', 1), ('Rohan Mehta', 'rohan@assetflow.local', 2),
  ('Sana Iqbal', 'sana@assetflow.local', 3) ON CONFLICT (email) DO NOTHING;

INSERT INTO users (employee_id, email, password_hash, role)
SELECT employee.id, account.email, crypt(account.password, gen_salt('bf')), account.role
FROM (VALUES
  ('admin@assetflow.com', 'AssetFlow#2026', 'Admin'),
  ('priya@assetflow.local', 'Employee#2026', 'Employee'),
  ('aditi@assetflow.local', 'Employee#2026', 'Department Head'),
  ('rohan@assetflow.local', 'Employee#2026', 'Asset Manager')
) AS account(email, password, role)
JOIN employees employee ON employee.email = account.email
ON CONFLICT (email) DO NOTHING;

INSERT INTO categories (name) VALUES
  ('Electronics'), ('Furniture'), ('Machinery'), ('Vehicles')
ON CONFLICT (name) DO NOTHING;

INSERT INTO assets (tag, name, category, status, location, assigned_to, department, condition, serial, utilization) VALUES
  ('AF-0114', 'Dell Latitude 7440', 'Electronics', 'Allocated', 'Bengaluru', 'Priya Shah', 'Engineering', 'Good', 'DL7440-1092', 88),
  ('AF-0062', 'Epson Projector', 'Electronics', 'Maintenance', 'HQ Floor 2', NULL, 'Facilities', 'Fair', 'EP-44190', 72),
  ('AF-0201', 'Ergonomic Chair', 'Furniture', 'Available', 'Warehouse', NULL, 'Facilities', 'Good', 'CH-88120', 34),
  ('AF-0087', 'Toyota Forklift', 'Machinery', 'Available', 'Warehouse', NULL, 'Field Ops', 'Good', 'FL-00917', 61),
  ('AF-0033', 'MacBook Pro 14', 'Electronics', 'Allocated', 'Mumbai', 'Arjun Nair', 'Engineering', 'Good', 'MBP-31342', 91)
ON CONFLICT (tag) DO NOTHING;

INSERT INTO bookings (resource, starts_at, ends_at, team)
SELECT 'Conference Room B2', '2026-07-12 09:00', '2026-07-12 10:00', 'Procurement Team'
WHERE NOT EXISTS (SELECT 1 FROM bookings);

INSERT INTO maintenance (asset_tag, title, status, tech)
SELECT * FROM (VALUES
  ('AF-0062', 'Projector bulb not turning on', 'Pending', ''), ('AF-0013', 'AC unit noisy compressor', 'Approved', ''),
  ('AF-0078', 'Forklift safety check', 'Technician', 'R. Varma'), ('AF-0097', 'Printer jam', 'In progress', 'R. Varma'),
  ('AF-0873', 'Chair repair', 'Resolved', 'M. Singh')) v
WHERE NOT EXISTS (SELECT 1 FROM maintenance);

INSERT INTO audit_items (asset_tag, asset_name, expected, result)
SELECT * FROM (VALUES
  ('AF-0114', 'Dell Latitude 7440', 'Desk E12', 'Verified'), ('AF-0201', 'Ergonomic Chair', 'Desk E14', 'Missing'),
  ('AF-0062', 'Epson Projector', 'Desk E15', 'Damaged')) v
WHERE NOT EXISTS (SELECT 1 FROM audit_items);

INSERT INTO activities (type, text) SELECT * FROM (VALUES
  ('asset', 'Laptop AF-0114 allocated to Priya Shah'), ('maintenance', 'Maintenance request AF-0055 approved'),
  ('booking', 'Conference Room B2 booked from 2:00 to 3:00 PM'), ('transfer', 'Transfer approved: AF-0033 to Facilities'),
  ('audit', 'Audit discrepancy flagged: AF-0062 damaged')) v WHERE NOT EXISTS (SELECT 1 FROM activities);
