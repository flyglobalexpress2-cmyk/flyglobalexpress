# FlyGlobalExpress

A single-repository courier booking, tracking, and billing platform split into two independently deployable applications:

```text
flyglobalexpress/
├── frontend/               # React 19 + Vite + Tailwind CSS (public site + admin subdomain UI)
│   ├── public/
│   ├── src/
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── .env.example
├── backend/                # Express 5 + TypeScript + Prisma + PostgreSQL API
│   ├── assets/logo.png     # Receipt logo for generated PDFs
│   ├── prisma/             # Schema, migrations, and seed script
│   ├── src/
│   ├── tests/
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── package.json
│   ├── tsconfig.json
│   └── .env.example
├── compose.yaml            # Local PostgreSQL 17 service for development
├── .gitignore
└── README.md
```

- **Public website:** `https://flyglobalexpress.com` (and `https://www.flyglobalexpress.com`)
- **Back-office portal:** `https://admin.flyglobalexpress.com` (visiting `flyglobalexpress.com/admin` redirects there automatically)
- **Backend API:** hosted separately (Railway Node.js + Railway PostgreSQL)

---

## 1. Local development

Use **Node.js 22+ (24 recommended)**, npm, and PostgreSQL 17 (or Docker Compose).

1. **Start local PostgreSQL** (optional if you already have PostgreSQL running):
   ```bash
   # Supply a strong local password (or set POSTGRES_PASSWORD in shell / root .env)
   POSTGRES_PASSWORD=your_local_password DB_PORT=5432 docker compose up -d --wait db
   ```
2. **Start the backend** in terminal 1:
   ```bash
   cd backend
   cp .env.example .env
   # Edit backend/.env with DATABASE_URL, JWT_SECRET (32+ chars), ADMIN_EMAIL, ADMIN_PASSWORD (8-72 chars)
   npm install
   npm run db:deploy
   npm run seed
   npm run dev
   ```
   Backend runs at `http://localhost:3001` (`GET /api/health` → `{"ok":true}`).
3. **Start the frontend** in terminal 2:
   ```bash
   cd frontend
   cp .env.example .env
   npm install
   npm run dev
   ```
   Frontend runs at:
   - Public site: `http://localhost:5173`
   - Back-office portal (local subdomain test): `http://admin.localhost:5173` (or `http://localhost:5173/admin`)
   When `VITE_API_URL` is blank in local dev, Vite proxies `/api` to `http://localhost:3001`.

---

## 2. Frontend installation and build

```bash
cd frontend
npm ci
```

Create `frontend/.env` (or `.env.production`) pointing to your live backend URL (no trailing slash):
```env
VITE_API_URL=https://api.flyglobalexpress.com
```

Build the production static bundle into `frontend/dist/`:
```bash
npm run build
```

Preview the production build locally:
```bash
npm run preview
```

> **Note:** `VITE_API_URL` is baked into the static bundle at build time by Vite. Never put database URLs, JWT secrets, or admin passwords in `frontend/.env`.

---

## 3. Backend installation and startup

```bash
cd backend
npm ci
npm run build
npm run db:deploy
NODE_ENV=production npm start
```

Available backend scripts (`backend/package.json`):
- `npm run dev` — run API with `tsx watch src/index.ts`
- `npm run build` — `prisma generate && tsc -p tsconfig.json` (outputs to `backend/dist/`)
- `npm start` — `node dist/index.js`
- `npm run db:deploy` — apply Prisma migrations (`prisma migrate deploy`)
- `npm run db:deploy:start` — apply migrations and start the API server
- `npm run seed` — create initial admin user and courier services (skips sample rates when `NODE_ENV=production`)
- `npm run test:domain` — run unit tests for pricing/state transitions (no DB needed)
- `npm test` — run full integration tests (requires `TEST_DATABASE_URL` ending in `_test`)

### CORS & security
`backend/src/index.ts` enforces an explicit CORS allowlist:
- `https://flyglobalexpress.com`
- `https://www.flyglobalexpress.com`
- `https://admin.flyglobalexpress.com`
- Plus any extra comma-separated origins in `CORS_ORIGINS` (e.g. `http://localhost:5173,http://admin.localhost:5173` for local dev).

The server binds to `0.0.0.0` on `process.env.PORT` (default `3001`), sets `trust proxy` via `TRUST_PROXY` (default `1` in production for accurate rate limiting behind Railway), and serves no frontend static files.

---

## 4. Railway backend deployment

1. Create a new project in **Railway** and connect your GitHub repo (`flyglobalexpress2-cmyk/flyglobalexpress`).
2. Add a **Service from GitHub Repo**.
3. Open **Settings → General → Root Directory** and set it to:
   ```text
   backend
   ```
4. Railway will detect `backend/Dockerfile` automatically (it installs OpenSSL, runs `npm ci && npm run build`, and starts with `npx prisma migrate deploy && node dist/index.js`).
   - If you use Railpack/Nixpacks instead of Docker, set:
     - Build Command: `npm run build`
     - Start Command: `npm run db:deploy:start`
5. Set **Healthcheck Path** to `/api/health`.
6. Add all required backend environment variables (see Section 8).
7. Generate a Railway public domain (or attach your custom domain `api.flyglobalexpress.com` under **Settings → Networking**).
8. After the first successful deploy, run the initial seed once from the Railway service shell (or locally with `DATABASE_URL` set to Railway's public DB URL):
   ```bash
   NODE_ENV=production npm run seed
   ```

---

## 5. Railway PostgreSQL configuration

1. Inside the same **Railway project**, click **+ New → Database → Add PostgreSQL**.
2. Wait for the PostgreSQL service to become healthy.
3. In your **backend service → Variables**, link `DATABASE_URL` using Railway's reference variable:
   ```env
   DATABASE_URL=${{Postgres.DATABASE_URL}}
   ```
4. Prisma migrations in `backend/prisma/migrations/` are applied automatically on startup by `npx prisma migrate deploy`.
   - **Never** run `prisma migrate reset` or `prisma db push --force-reset` against production data.
   - Use Railway's database backups tab (or `pg_dump`) for regular backups.

---

## 6. Termux frontend deployment

Run the built frontend inside Ubuntu (`proot-distro`) on Termux:

1. **In Termux:**
   ```bash
   pkg update && pkg upgrade -y
   pkg install proot-distro -y
   termux-wake-lock
   proot-distro install ubuntu
   proot-distro login ubuntu
   ```
2. **Inside Ubuntu, install Node.js, git, and a lightweight static server:**
   ```bash
   apt update && apt upgrade -y
   apt install -y curl git
   curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
   apt install -y nodejs
   npm install -g pm2 serve
   ```
3. **Clone, configure, and build `frontend/`:**
   ```bash
   git clone https://github.com/flyglobalexpress2-cmyk/flyglobalexpress.git
   cd flyglobalexpress/frontend
   npm ci
   echo "VITE_API_URL=https://api.flyglobalexpress.com" > .env
   npm run build
   ```
4. **Serve `frontend/dist/` as a SPA with `pm2`:**
   ```bash
   pm2 start "serve -s dist -l 4173" --name flyglobalexpress-web
   pm2 save
   ```
   Verify locally: `curl -I http://127.0.0.1:4173` → `HTTP 200`.

5. **Keep Termux alive:** disable Android battery optimization for Termux (**Settings → Apps → Termux → Battery → Unrestricted**) and keep the phone plugged in on stable Wi-Fi.

To update after pushing changes to GitHub:
```bash
cd ~/flyglobalexpress && git pull
cd frontend && npm ci && npm run build
pm2 restart flyglobalexpress-web
```

---

## 7. Cloudflare Tunnel configuration

1. Add `flyglobalexpress.com` to a free **Cloudflare** account and point your domain registrar's (GoDaddy) custom nameservers to the two Cloudflare nameservers.
2. In **Cloudflare Zero Trust → Networks → Tunnels → Create a tunnel → Cloudflared**.
3. Install `cloudflared` inside Ubuntu (ARM64):
   ```bash
   curl -L https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-arm64.deb -o cloudflared.deb
   dpkg -i cloudflared.deb
   pm2 start "cloudflared tunnel run --token YOUR_TUNNEL_TOKEN" --name cloudflared
   pm2 save
   ```
4. Under **Public Hostnames**, route all three frontend domains to the Termux static server (`http://127.0.0.1:4173`):
   - `flyglobalexpress.com` → `http://127.0.0.1:4173`
   - `www.flyglobalexpress.com` → `http://127.0.0.1:4173`
   - `admin.flyglobalexpress.com` → `http://127.0.0.1:4173`
5. In Cloudflare **DNS**, point your API subdomain (e.g., `api.flyglobalexpress.com`) to your Railway backend service via the CNAME target Railway displays in **Settings → Networking**.
6. Set `VITE_API_URL=https://api.flyglobalexpress.com` in `frontend/.env` and rebuild `frontend/` (`npm run build && pm2 restart flyglobalexpress-web`).

*(Optional: add a Cloudflare Access policy on `admin.flyglobalexpress.com` for an extra login gate before the back-office portal.)*

---

## 8. Environment variables

### Frontend (`frontend/.env.example`)
| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_URL` | Production | Public backend API base URL, e.g. `https://api.flyglobalexpress.com` (no trailing slash). Leave blank locally to use Vite's `/api` proxy. |
| `VITE_DEV_PROXY_TARGET` | No | Local Vite dev proxy target override (default: `http://localhost:3001`). |

### Backend (`backend/.env.example`)
| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection URL (provided by Railway PostgreSQL). |
| `JWT_SECRET` | Yes | Random signing secret, minimum 32 characters (`openssl rand -hex 32`). |
| `ADMIN_EMAIL` | Seed | Initial administrator email for `npm run seed`. |
| `ADMIN_PASSWORD` | Seed | Initial administrator password (8–72 characters) for `npm run seed`. |
| `PORT` | No | HTTP port to bind on `0.0.0.0` (default `3001`; Railway injects automatically). |
| `NODE_ENV` | Prod | Set to `production` on Railway. |
| `CORS_ORIGINS` | No | Optional comma-separated extra allowed origins (e.g. `http://localhost:5173,http://admin.localhost:5173`). Production domains are always allowed. |
| `TRUST_PROXY` | No | Reverse-proxy hop count for rate limiting (defaults to `1` in production). |
| `TEST_DATABASE_URL` | Tests | Separate disposable PostgreSQL database URL ending in `_test`. |

Never commit `.env`, `.env.*` (other than `.env.example`), passwords, JWT secrets, or tunnel tokens.

---

## Verification checklist

- `cd frontend && npm ci && npm run build` passes cleanly
- `cd backend && npm ci && npm run build` passes cleanly
- `cd backend && npm run test:domain` passes
- `GET /api/health` returns `{"ok":true}`
- CORS preflight (`OPTIONS`) allows `https://flyglobalexpress.com`, `https://www.flyglobalexpress.com`, and `https://admin.flyglobalexpress.com` and blocks unknown origins
- `POST /api/login` returns a JWT accepted by `/api/staff/dashboard`
- Public site renders at `/`; `admin.flyglobalexpress.com` renders the office sign-in directly; `flyglobalexpress.com/admin` redirects to `https://admin.flyglobalexpress.com`
