# AssetFlow

AssetFlow is a PostgreSQL-first Enterprise Asset and Resource Management System built for the Odoo Hackathon virtual round. It connects asset registration, allocation, transfers, shared-resource booking, maintenance, physical audits, analytics, permissions, and database audit trails. The same SQL schema runs against local PostgreSQL or a hosted PostgreSQL connection.

## Technology

- React 19 and Vite
- Express 5 API
- PostgreSQL 17
- Native CSS with responsive light and dark themes
- Phosphor icons
- PostgreSQL-backed accounts, password hashing, sessions, and role permissions
- Database-enforced overlap protection, allocation locks, indexes, constraints, and trigger-generated change history

## Prerequisites

Install these before starting:

- Node.js 20 or newer
- npm
- PostgreSQL 17
- Git

PostgreSQL Stack Builder is not required. You can close it after installing PostgreSQL; AssetFlow only needs the PostgreSQL server and command-line tools.

## Installation on Windows

All commands below are PowerShell commands and should be run from the project root.

### 1. Create the PostgreSQL database

The provided example uses port `5433`. If your PostgreSQL installation uses the standard port `5432`, use that port in both commands and in `backend/.env.local`.

```powershell
createdb -U postgres -p 5433 assetflow
```

If `createdb` is not recognized, run it with the PostgreSQL installation path:

```powershell
& "C:\Program Files\PostgreSQL\17\bin\createdb.exe" -U postgres -p 5433 assetflow
```

If the database already exists, continue to the next step.

### 2. Configure the API

```powershell
Copy-Item backend/.env.example backend/.env.local
```

Open `backend/.env.local` and replace `your_password` with the password chosen during PostgreSQL installation:

```env
DATABASE_URL=postgresql://postgres:your_password@localhost:5433/assetflow
DATABASE_PROVIDER=local
PORT=4000
```

Do not commit `.env.local`. It is already ignored by Git.

### 3. Install the backend and initialize PostgreSQL

```powershell
cd backend
npm install
npm run db:setup
```

The setup command creates the schema, extensions, demo data, role accounts, and session tables. It is safe to run again.

### 4. Start the API

Keep this terminal open:

```powershell
npm run dev
```

The API runs at `http://localhost:4000`. Check it with:

```powershell
Invoke-RestMethod http://localhost:4000/api/health
```

### 5. Install and start the frontend

Open a second PowerShell terminal in the project root:

```powershell
cd frontend
npm install
npm run dev
```

Open the URL printed by Vite, normally `http://localhost:5173`.

If PowerShell blocks `npm.ps1`, use `npm.cmd` instead:

```powershell
npm.cmd install
npm.cmd run dev
```

## Demo accounts

| Access | Email | Password |
|---|---|---|
| Admin | `admin@assetflow.com` | `AssetFlow#2026` |
| Employee | `priya@assetflow.local` | `Employee#2026` |

Signup always creates an Employee account. Administrators assign Department Head and Asset Manager access from Organization Setup. The Express API also checks every protected write operation, so hiding a button is not the only permission control.

## Role access

| Role | Main capabilities |
|---|---|
| Admin | Organization setup, employee roles, audits, all modules, and global reports |
| Asset Manager | Asset registration, allocation, transfers, maintenance approvals, and audits |
| Department Head | Department allocation requests, bookings, maintenance, and reports |
| Employee | Assigned assets, transfer requests, bookings, and maintenance requests |

## Included modules

1. Scrollable product home and responsive dashboard preview
2. Login, employee signup, PostgreSQL sessions, and role-based access
3. Organization departments, categories, employee directory, and role assignment
4. Asset registration, lifecycle state, search, filters, condition, and location
5. Guarded allocation and transfer requests that prevent double allocation
6. Shared-resource booking with PostgreSQL overlap validation
7. Maintenance approval workflow and technician progress board
8. Physical audit verification and discrepancy reporting
9. Utilization analytics, maintenance-frequency graphs, idle assets, and CSV export
10. Activity logs and notifications
11. PostgreSQL control center with live provider, version, size, schema metrics, row inventory, extensions, and change history

The light theme is the default. Use the moon/sun button to switch themes. Clicking the AssetFlow logo from the application returns to the public home page without destroying the current session.

## Choose local or hosted PostgreSQL

AssetFlow does not switch between different database engines. It switches only the `DATABASE_URL`, so local development and cloud deployment use the same PostgreSQL schema and SQL behavior.

| Mode | `DATABASE_URL` points to | Best use |
|---|---|---|
| Local | PostgreSQL running on your computer | Hackathon judging, offline development, full local ownership |
| Cloud | A pooled Neon or Supabase PostgreSQL URL | Vercel deployment and public demo |

For local mode, keep `DATABASE_PROVIDER=local`. For a hosted connection use `DATABASE_PROVIDER=Neon` or `DATABASE_PROVIDER=Supabase`. This value is only a display label; PostgreSQL remains the database engine.

## Deploy to Vercel with free hosted PostgreSQL

Neon is the recommended deployment option because its free plan supports pooled PostgreSQL connections suitable for serverless functions. Supabase PostgreSQL also works when its transaction pooler connection string is used.

### 1. Create the hosted database

Create a free Neon project and copy both connection strings from its **Connect** dialog:

- Direct URL: use temporarily when running schema setup.
- Pooled URL: hostname contains `-pooler`; use this on Vercel.

### 2. Initialize the hosted database

From PowerShell, run the setup command with the direct hosted URL without saving the secret in Git:

```powershell
$env:DATABASE_URL="postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require"
$env:DATABASE_PROVIDER="Neon"
npm install
npm run db:setup
Remove-Item Env:DATABASE_URL
```

This creates the extensions, relational schema, demo accounts, exclusion constraints, indexes, triggers, and seed data.

### 3. Import the repository into Vercel

Use the repository root as the Vercel project root. The included `vercel.json`, root `package.json`, and `api/index.js` build the Vite frontend and deploy the Express API as a Vercel Function.

Add these variables in **Vercel → Project → Settings → Environment Variables** for Production and Preview:

```env
DATABASE_URL=your_pooled_postgresql_url
DATABASE_PROVIDER=Neon
NODE_ENV=production
```

Redeploy after saving the variables. Validate these routes after deployment:

```text
/api/health
/
```

Then sign in as Admin and open **Database** in the sidebar to verify the hosted schema and trigger history.

### 4. Optional CLI deployment

```powershell
npx vercel
npx vercel --prod
```

Do not commit database URLs, passwords, `.env.local`, Vercel tokens, or generated `.vercel` project metadata.

## Production build

```powershell
cd frontend
npm run build
npm run preview
```

For the API:

```powershell
cd backend
npm start
```

## Project structure

```text
backend/
  db/                 PostgreSQL schema and seed data
  scripts/            Cross-platform database setup
  src/index.js        Express API, authentication, and permissions
api/
  index.js            Vercel serverless API entry
frontend/
  src/App.jsx         Home, login, application shell, and routing state
  src/data.js         Local demo fallback data
  src/features/       AssetFlow feature modules
  src/styles.css      Responsive light and dark design system
docs/
  HOURLY_UPLOAD_PLAN.md
vercel.json            Vercel build, API rewrite, and SPA routing
```

## Troubleshooting

- `password authentication failed`: correct the password in `backend/.env.local`.
- `ECONNREFUSED` on port 5433: verify PostgreSQL is running and confirm whether it uses port 5432 or 5433.
- `database "assetflow" does not exist`: repeat the database creation command.
- `authentication server is unavailable`: start PostgreSQL first, then start the backend before the frontend.
- Port 4000 or 5173 is busy: stop the old Node process or use another frontend port with `npm run dev -- --port 5174`.
- After changing `schema.sql` or `seed.sql`: run `npm run db:setup` again from `backend`.

The four-member hourly contribution plan is available in [docs/HOURLY_UPLOAD_PLAN.md](docs/HOURLY_UPLOAD_PLAN.md).
