# FlyGlobalExpress

A single-office courier booking, tracking and billing application. The public React website and authenticated office workspace use the same Express API and PostgreSQL records. No carrier or payment gateway credentials are required.

## Run locally

Use Node.js 24, npm and PostgreSQL 17 (or Docker Compose).

1. Copy `.env.example` to `.env`. Set a strong database password in both database settings, a random JWT secret of at least 32 characters, an administrator email, and a unique password of 8–72 characters. Generate secrets locally with `openssl rand -hex 32`. Never commit the environment file.
2. Run `docker compose up -d --wait db`, or point DATABASE_URL at an existing empty PostgreSQL database. DB_PORT changes the host port in Compose; update the connection URL to match.
3. Run `npm ci`, `npx prisma generate`, `npm run db:deploy` and `npm run seed`.
4. Run `npm run dev`. Open http://localhost:5173 and visit /admin to sign in. Vite proxies API requests to port 3001. The production build can instead be served on one port with `npm run build && npm start`.

The seed creates six services and, in development, example INR rates for India and selected international routes. It creates no shipment, tracking event, payment or fictitious customer. Production seeding skips sample rates. Re-running the seed preserves existing users and settings. The generated local development admin credentials for this checkout are in the ignored .env file.

## Office setup and daily use

In Settings enter the business name, HTTPS logo URL, phone, email, office address and international WhatsApp number (digits only). The WhatsApp action appears once configured. Add individual staff accounts. Admins manage partners, rates and settings. Staff can handle customers, enquiries, bookings, tracking and payments. Staff tokens live in page memory and expire after four hours; reloading the browser requires a new login.

Add each contracted partner, its official HTTPS tracking website and supported services. Publish a rate per service, two-letter destination country, optional origin PIN prefix and optional destination postal prefix. Origin is India. Blank prefixes match all postal codes in the selected scope. Longest destination match wins, followed by longest origin match. The first billing increment costs the base charge; later increments use the additional increment price. Dimensional kg = length × width × height in cm divided by the tariff divisor. Round the larger of actual and dimensional weight up to a whole billing increment. A flat fee is added once. The quote includes freight and fee; enter final retail prices according to the business's tax treatment. No applicable tariff yields an enquiry message.

Review online requests or create a walk-in. Edit pending details, verify the quote, select an existing billing customer or create one on confirmation, and enter the payment received. Zero or partial payment leaves an outstanding balance. Confirming freezes the price and creates the internal tracking number and opening event. Record further payments against the outstanding balance and download printable PDF receipts. Assign a partner, enter the AWB and actual partner charge, then record verified movements. Customers use the internal number on /track and can open the official carrier website with the AWB. Completed shipment history and receipt snapshots are preserved.

Dashboard totals include all intake records, and today's bookings use India time. Revenue is cash collected across the four manual payment methods. Shipment gross profit is the confirmed retail charge minus recorded carrier cost; it remains pending until cost entry. Cancellation and return update shipment history. Any related cash reimbursement is handled outside this release.

## Structure and API

- src/ contains the public routes, booking wizard, dashboard and management forms. Vite bundles React, Tailwind, Lucide and Recharts.
- server/domain.ts defines validated booking data, decimal pricing and lifecycle transitions. server/core.ts provides database and access controls. operations.ts owns booking, dispatch, payment and PDF operations. config.ts owns administrative configuration. index.ts serves the API and built website.
- prisma/schema.prisma and migrations/ define users, customers, shipments (including pending requests), tracking events, partners and services, rate cards, payments, enquiries and settings. Booking details and issued receipt details are historical snapshots. Rates, charges and payments use database decimals.
- Public API: GET /api/catalog, GET /api/health, POST /api/quote, /api/bookings, /api/track, /api/enquiries and /api/login.
- Staff API under /api/staff: dashboard, bookings, customers, partners, enquiries, receipts/:id. Bookings support edit, confirm, reject, assignment, events and payments.
- Admin API under /api/admin: partners, rates, users and settings. Protected requests require Authorization: Bearer followed by the staff token. Tracking responses expose only route cities, service, dates, approved public locations and carrier details.

## Verification

Create a separate database whose name ends in _test. Set TEST_DATABASE_URL in .env, migrate that database, and run the suite:

    docker compose exec db createdb -U courier courier_test
    node --env-file=.env --input-type=module -e "import {execFileSync} from 'node:child_process'; execFileSync('npx',['prisma','migrate','deploy'],{env:{...process.env,DATABASE_URL:process.env.TEST_DATABASE_URL},stdio:'inherit'})"
    npm test
    npm run build

The integration test starts an ephemeral HTTP server and creates uniquely named fixtures in the test database. It exercises real PostgreSQL writes, roles, rate snapshots, duplicate submissions, overpayment protection, dispatch rules, public tracking, PDF downloads and dashboard aggregation. Test records stay in the disposable database.

## Deployment

Build the frontend and server with npm run build, apply migrations with npm run db:deploy and run NODE_ENV=production npm start. For a container, build with docker build -t flyglobalexpress . and supply production environment variables at runtime. Use a database reachable from the container. Run migrations and initial seeding as one-off release commands. Store secrets in the deployment environment, expose the application through HTTPS, and keep the database private. Configure trusted proxy hops for the actual reverse proxy topology before relying on per-client rate limits. Use persistent PostgreSQL storage, backups and a restore rehearsal. Replace example rates, review policy text in src/Public.tsx, confirm contact details and verify carrier agreements before accepting live bookings.

Homepage freight photograph is served locally from public/terminal.jpg (Unsplash image 1494412519320-aa613dfb7738). Public reference workflows reviewed: manvicourier.com and americanlogistics.in.
