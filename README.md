# KhetSetu

KhetSetu matches expected harvests with real buyer demand before the harvest. It also shows farmers what they take home after costs.

- **Requirements:** [`docs/PRD_TRD.md`](docs/PRD_TRD.md)
- **Design:** `khetsetu.figcraft` (FigCraft)

## Contents

- [Repository layout](#repository-layout)
- [Quick start](#quick-start)
- [Demo accounts](#demo-accounts)
- [Locked price vs mandi](#locked-price-vs-mandi)
- [Architecture](#architecture)
- [API reference](#api-reference)
- [Database](#database) (incl. [live mandi prices](#live-mandi-prices-agmarknet))
- [Feature status](#feature-status)
- [Checks](#checks)

---

## Repository layout

```
apps/
  api/      Laravel 13: REST API (/api/v1, Sanctum) + Admin console (React + Inertia, /admin)
  web/      Next.js 16: Buyer portal, FPO dashboard, Logistics, Operations
  mobile/   Expo SDK 58 (React Native): Farmer app (EN / मराठी / हिंदी / বাংলা)
packages/
  tokens/   Design tokens from the FigCraft design system (TS + CSS/Tailwind v4)
design/
  assets/   Logo SVGs and generated app icons (exported from FigCraft)
docs/       Product and technical requirements
docker-compose.yml   PostgreSQL 17 + PostGIS, Redis
```

### Where each design page is built

| FigCraft page | App | Route |
|---|---|---|
| Farmer app, Auth & onboarding (A1–A6), Marathi/Hindi/Bengali | `apps/mobile` | — |
| Buyer portal (B1–B12), web sign-in (W1) | `apps/web` | `/buyer`, `/login` |
| FPO dashboard (P1–P2) | `apps/web` | `/fpo` |
| Logistics (L1–L2) | `apps/web` | `/logistics` |
| Operations (O1–O2) | `apps/web` | `/operations` |
| Admin (AD1–AD8) | `apps/api` | `/admin` |
| 00 · Design System | `packages/tokens` | — |

---

## Quick start

Run each step from the repository root.

### 1. Database and Redis

Postgres runs on host port **5433**, Redis on **6380**.

```bash
docker compose -p khetsetu up -d
```

### 2. API and Admin: http://localhost:8000

```bash
cd apps/api
composer install && npm install
cp .env.example .env && php artisan key:generate   # first time only
php artisan migrate --seed
composer run dev                                   # or: php artisan serve + npm run dev
```

### 3. Web portals: http://localhost:3000

```bash
cd apps/web
npm install
cp .env.example .env.local
npm run dev
```

### 4. Farmer app (Expo)

```bash
cd apps/mobile
npm install
cp .env.example .env
npx expo start
```

> On a physical phone, set `EXPO_PUBLIC_API_URL` to your machine's LAN IP, e.g. `http://192.168.1.10:8000/api/v1`.

### OTP codes

There is no SMS adapter yet (`OTP_LOG_ONLY=true`). OTP codes are written to `apps/api/storage/logs/laravel.log`.

So testers can sign in to the app without SMS, the numbers in `OTP_DEMO_PHONES` accept the fixed code `OTP_DEMO_CODE` (`123456` in `.env.example`). Every other number still gets a random code. Demo sign-in is off unless both values are set. Only list seeded demo accounts, and clear both values once a real SMS provider is connected. The app shows a tappable "Demo login" hint on the phone and code screens when `EXPO_PUBLIC_DEMO_PHONE` and `EXPO_PUBLIC_DEMO_CODE` are set in `apps/mobile/.env` (see `.env.example`). Leave them empty for real builds, and restart Expo after changing `.env`.

### Reset demo data

```bash
cd apps/api && php artisan migrate:fresh --seed
```

---

## Demo accounts

These accounts are created by the local seed (`APP_ENV=local`). The password for all web accounts is `password`.

| Role | Sign in with | Where |
|---|---|---|
| Admin | `admin@khetsetu.test` | http://localhost:8000/admin |
| Buyer | `procurement@freshmart.test` | http://localhost:3000 |
| FPO | `sachin@nashikagro.test` | http://localhost:3000 |
| Logistics | `dispatch@sahyadri.test` | http://localhost:3000 |
| Operations | `ops@khetsetu.test` | http://localhost:3000 |
| Farmer (Ramesh) | phone `98220 41870`, code `123456` | Expo app |
| Farmer (Sunita, Vijay) | phone `98220 41871` / `98220 41872`, code `123456` | Expo app |
| New farmer (onboarding) | phone `99999 00001`, code `123456` | Expo app. Starts onboarding until you finish it; reseed to start over |

The admin console has no sign-up page. Admin accounts come from `AdminUserSeeder`, or an existing admin grants admin to a user in Admin › Users (AD3).

On a server (any `APP_ENV` other than `local`), set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (12+ characters) in `.env`, then run:

```bash
php artisan db:seed --class=AdminUserSeeder --force
```

Without both values the seeder skips, so a server never gets the demo password. Re-running is safe and resets that admin's password to `ADMIN_PASSWORD`.

### Demo walk-through

1. Sahyadri (logistics) quotes **SHP-0152**.
2. FreshMart (buyer) signs the agreement and books the truck.
3. Sahyadri weighs, departs and delivers.
4. FreshMart confirms receipt.
5. Ops pays the batch.

Run `php artisan migrate:fresh --seed` to reset the scenario, for example after a farmer accepts or counters an offer.

---

## Locked price vs mandi

Price charts, crop doctors and farm diaries tell a farmer what *might* happen. KhetSetu shows what the locked deal *did* earn, compared with the farmer's real alternative: taking the same produce to the best nearby mandi on that day.

For each order, `App\Domain\Pricing\MandiComparison`:

1. Finds the best mandi for the crop near the farm, using the latest AGMARKNET modal price. "Best" means the highest net after costs (`MandiNetEstimator`).
2. Gets the mandi net per kg: modal − handling (₹1.00/kg) − distance × ₹0.025/kg/km. Both rates are set in `config/khetsetu.php`.
3. Gets the KhetSetu net per kg: the paid payout ÷ weighed kg once paid (`final: true`), or the estimated net from the match before that.
4. Calculates gain = (KhetSetu net − mandi net) × kg, rounded to whole rupees. **A gain can be negative.** The app then says "₹X less than … mandi today" and does not hide it.

| Where | Field | Shown as |
|---|---|---|
| `GET farmer/orders`, `GET farmer/orders/{number}` | `vs_mandi` per order: `market, km, mandi_modal, mandi_net_per_kg, locked_price, net_per_kg, kg, gain, final, observed_at` | F4 order cards: "Expected ₹1,337 more than Nashik mandi" |
| `GET farmer/orders/{number}/payout` | `vs_mandi` (same shape) | F5 payment: a "Locked price vs mandi" card with both rates per kg |
| `GET farmer/dashboard` | `vs_mandi: {gain, orders}`, the total over all orders that have a comparison | F1 home: "₹74 more than selling at the mandi" under secured income |
| `GET buyer/dashboard` | `stats.vs_mandi: {landed_per_kg, mandi_per_kg, percent_below, saved}`. The mandi side is the modal at the mandi nearest the DC + handling + transport to the DC | B1 "Avg landed cost": "11% below mandi · ₹5,176 saved" |

`vs_mandi` is `null` if the crop has no mandi price, or if the order is cancelled or rejected.

Demo values after `migrate:fresh --seed`:

| Order | Farmer | Locked | Best mandi | Gain |
|---|---|---|---|---|
| ORD-0142 (paid) | Ramesh | ₹19.50/kg | Pune · Gultekdi, 151 km | ₹74 |
| ORD-0146 | Sunita | ₹18.00/kg onion | Nashik, 27 km | ₹1,337 |
| ORD-0147 | Vijay | ₹18.00/kg onion | Nashik, 28 km | ₹1,048 |

FreshMart's buyer dashboard shows a landed cost of ₹19.21/kg, against ₹21.52/kg at the mandi.

---

## Architecture

### API (`apps/api`)

Responses use the PRD §13.1 envelope. Routes live in `apps/api/routes/api.php`.

Domain services:

| Service | Responsibility |
|---|---|
| `NetReturnCalculator` | Net return after costs (integer paise math) |
| `MatchScorer` | Match scoring with the §14.4 weights in `config/khetsetu.php` |
| `OtpService` | Hashed codes, expiry, attempt limit, rate limiting |
| `DemandMatcher` | PostGIS radius search over verified lots and forecasts; sends scored offers to farmers |
| `MatchAcceptance` | Farmer acceptance of matches |
| `PoolService` | Confirm pool → agreement + shipment; book quote → weight-based cost split |
| `TripService` | Weigh, depart, deliver |
| `SettlementService` | Receipt, deductions, disputes, payout batches |

### Web (`apps/web`)

- The Sanctum token lives in an httpOnly cookie set by `src/app/api/session`.
- The browser calls Laravel only through the same-origin proxy `src/app/api/ks/[...path]`. Mutations need the `x-ks-client` header.
- `src/proxy.ts` sends visitors without a session to `/login`.
- Data is fetched with React Query (`src/lib/api.ts`, types in `src/lib/types.ts`).

### Mobile (`apps/mobile`)

- Live data through React Query: `src/lib/api.ts` (types and endpoints), `src/lib/queries.ts` (hooks).
- A 401 sends the farmer back to sign-in.
- Times always show in IST.

---

## API reference

All routes are under `/api/v1`.

### Auth

| Endpoint | Notes |
|---|---|
| `POST auth/otp/send` | Farmer OTP |
| `POST auth/otp/verify` | Returns a Sanctum token; reports an existing farmer profile so returning farmers skip onboarding |
| `POST auth/login` | Portal sign-in (email + password, portal roles only, 14-day token). Rate limited per account |
| `GET auth/me` | Includes the user's `workspaces` (also returned by login) |
| `PATCH auth/profile` | |
| `POST auth/logout` | |

### Catalogue

| Endpoint | Notes |
|---|---|
| `GET crops` | |
| `GET collection-hubs` | |
| `GET market-prices?crop=TOM` | Latest AGMARKNET modal per mandi, distance from the farm, net after costs |
| `POST price-alerts` | |
| `POST net-return/calculate` | |

### Farmer

All farmer routes are scoped to the signed-in farmer and return **409** until onboarding is done.

| Endpoint | Notes |
|---|---|
| `POST farmers/onboarding` | |
| `GET farmer/dashboard` | `vs_mandi` is the total gain over the mandi |
| `GET`, `POST farmer/farms` | |
| `GET farmer/demand` | |
| `GET`, `POST`, `PATCH harvest-forecasts` | |
| `GET farmer/offers`, `GET farmer/offers/{id}` | |
| `POST farmer/offers/{id}/accept` | Honours `Idempotency-Key`; opens an order in `pending_confirmation` and reserves stock |
| `POST farmer/offers/{id}/reject` | |
| `POST farmer/offers/{id}/counter` | |
| `GET farmer/orders`, `GET farmer/orders/{number}` | Each order has `vs_mandi`. See [Locked price vs mandi](#locked-price-vs-mandi) |
| `GET farmer/orders/{number}/payout` | Includes `vs_mandi` |
| `GET farmer/shipments/{id}` | |
| `POST farmer/shipments/{id}/respond` | |
| `GET`, `PATCH farmer/preferences` | |

### Notifications

`GET notifications`, `POST notifications/{id}/read`, `POST notifications/read-all`

### Buyer (`role:buyer`, prefix `buyer/`)

| Resource | Actions |
|---|---|
| `dashboard` | `stats.vs_mandi`: landed cost vs the mandi nearest the DC |
| `delivery-locations` | |
| `supply` | Lots + forecasts within a radius of the DC, with landed cost |
| `prices` | Mandis vs pooled landed cost |
| `supply-forecast` | |
| `demands` | List, create/post, show (matches + pool + cost estimate), `publish`, `match`, `pool`, `matches/{id}/accept-counter` |
| `orders` | `confirm`, `receive` (accepted kg + rejection reason), `dispute` |
| `shipments` | Show, `quotes`, `book` (sign agreement + book truck) |
| `agreements` | |

### FPO (`role:fpo_admin`, prefix `fpo/`)

`overview`, `members`, `members/{farmer}/forecasts`

### Logistics (`role:logistics`, prefix `logistics/`)

`loads`, `loads/{number}/quote`, `trips`, `trips/{number}`, `trips/{number}/stops/{member}/weigh`, `…/depart`, `…/deliver`

### Operations (`role:operations,admin`, prefix `ops/`)

`board`, `auto-pool`, `settlements`, `payout-batches`

Payouts use a simulated rail by default (`PAYOUTS_DRIVER=simulated`); UTRs start with `SIM`.

---

## Database

### Schema

Migrations live in `apps/api/database/migrations/2026_12_14_14*`, one per domain, in this order:

1. PostGIS
2. Organizations & hubs
3. Catalogue & mandi prices
4. Farmers / farms
5. Buyers & demands
6. Forecasts & produce lots
7. Matches & responses
8. Agreements & orders
9. Logistics (shipments, quotes, events)
10. Payments, payouts & disputes
11. Platform (notifications, idempotency keys, settings, audit log)

Highlights:

- 57 tables, UUID keys, `DECIMAL` money and quantities.
- PostGIS `geography(Point,4326)` with GiST indexes.
- ~50 PostgreSQL CHECK / partial-unique constraints for PRD §12.4: no overselling, one lot-or-forecast per match, paid payouts need a UTR, one accepted quote per shipment, one default delivery location, unique payment references.
- Postgres-only DDL is skipped on sqlite (`App\Support\Database\Schema`).
- Models for every table live in `app/Models`. The `matches` table maps to `SupplyMatch`, because `match` is a PHP keyword.

### MySQL / MariaDB (e.g. Hostinger shared hosting)

PostgreSQL + PostGIS is the reference database, but the API also runs on MySQL 8 and MariaDB 10.11 (checked against MariaDB 10.11: migrations, seed, every portal and farmer endpoint, and the full quote → book → weigh → deliver → receive → pay flow). Set in `apps/api/.env`:

```bash
DB_CONNECTION=mariadb        # or mysql
DB_HOST=localhost
DB_PORT=3306
DB_DATABASE=...
DB_USERNAME=...
DB_PASSWORD=...
```

Then `php artisan migrate --force`, `php artisan db:seed --force` (catalogue and settings), and the admin seeder above. Sessions, cache and queue already use the database, so Redis is not needed. PHP 8.3+ is required.

What differs from PostgreSQL:

- Points are stored as `"lat,lng"` text and distances are computed in PHP (`App\Support\Geo`, haversine). Both are straight-line distances and agree with PostGIS to within about 0.5% (for example 143.9 km vs 143.3 km for Sunita's farm to the Pune DC).
- The PostgreSQL CHECK constraints and partial unique indexes (no overselling, one default delivery location, paid payouts need a UTR, and so on) are not created. The API validates the same rules, but the database itself no longer backs them up.
- The 11 tests in `tests/Feature/Database` need PostgreSQL and skip otherwise.

### Live mandi prices (AGMARKNET)

Mandi prices come from AGMARKNET through the data.gov.in API ("Current Daily Price of Various Commodities from Various Markets (Mandi)", Ministry of Agriculture). The feed holds **today's** prices only, and mandis report through the day.

1. Get a free API key: sign in at [data.gov.in](https://data.gov.in) and open *My Account › Generate Key*. (The public sample key returns only 10 rows per request.)
2. Add it to `apps/api/.env`. Never commit it.
   ```bash
   DATA_GOV_IN_KEY=your-key
   AGMARKNET_STATES=Maharashtra   # comma-separated
   ```
3. Run it once with `php artisan agmarknet:sync`, or click **Sync now** on Admin › Price sources (AD7).
4. After that, the scheduler syncs at 09:15, 12:15, 15:15, 18:15 and 21:15 IST. On a server, add one cron entry (in hPanel › Cron Jobs on Hostinger):
   ```bash
   * * * * * cd /path/to/apps/api && php artisan schedule:run >> /dev/null 2>&1
   ```

How `App\Domain\Pricing\AgmarknetSync` works:

- It stores only the crops and mandis mapped in `config/khetsetu.php` › `agmarknet`, for example `Pune · Gultekdi => ['Pune']` and `Pune · Moshi => ['Pune(Moshi)']`.
- Rows for other mandis are skipped and listed as "unmapped" in the command output and the import log. To use one, add the mandi with its location to `CatalogueSeeder` and add a line to the config map.
- If the feed lists several varieties of one crop at one mandi on one day, the highest modal price is kept. This makes the mandi side as strong as possible, so "more than the mandi" is never overstated.
- New rows are `unverified`. AD7 can verify or reject them, and rejected rows are not used for net prices. A re-run on the same day updates rows in place.
- Every run is logged in `price_history_imports`. A failure (no key, bad key, API down) is written to the source's `last_error`, which AD7 shows.
- Manual entry on AD7 still works as a fallback.

The demo seed's prices are dated 13 Jan 2027 (the demo's "today"), so on a seeded database they stay the latest. Real synced prices take over on a database without demo data.

### Settings

Admin › Settings (AD5) stores platform rules in `system_settings` (`App\Support\Settings`). Matching weights, the offer TTL and the payout target are read by the app. The default radius, farmer auto-approval and truck cost split are stored, but nothing reads them yet.

### Seeders

| Seeder | Runs | Contents |
|---|---|---|
| `CatalogueSeeder` | Always | Crops, varieties, grades, mandis, price sources |
| `SettingsSeeder` | Always | Matching weights, radius, TTLs |
| `AdminUserSeeder` | Everywhere. Local defaults to `admin@khetsetu.test` / `password`; elsewhere needs `ADMIN_EMAIL` + `ADMIN_PASSWORD` | The platform admin |
| `DemoSeeder` | `APP_ENV=local` only | Nashik FPO, Sinnar hub, four farmers, three buyers, demands, matches, orders ORD-0142–0144, shared truck SHP-0142 and a paid payout batch, matching the FigCraft screens |

Seeders are safe to re-run.

---

## Feature status

| Area | Status |
|---|---|
| **API** | All endpoints in the [API reference](#api-reference) are implemented |
| **Admin** | Every frame is built: AD1 overview, AD2 verification review (approve/reject farmers, buyers, organisations, transporters), AD3 users (search, suspend, grant admin), AD4 disputes (investigate, release or reduce the held payout), AD5 settings, AD6 crop catalogue, AD7 price sources (live AGMARKNET sync with "Sync now", manual entry, price quality check), AD8 orders & audit log. Every admin action is written to `audit_logs`. Sign-in only, with no self sign-up |
| **Web** | Every portal frame is built against the API: W1 sign-in; buyer B1 dashboard, B10 find produce, requirements + B3 post form with live supply forecast, B2 matching & pooling, B11 orders (receipt, partial acceptance, disputes), B4 quotes & sign-and-book, B9 agreement, B5 shipment tracking, B12 market prices; FPO P1–P2; logistics L1–L2; operations O1–O2 |
| **Mobile** | Every farmer-app frame is built (S1–S3 splash, A1–A6 onboarding, F1–F13). Accept, decline, counter-offer, shared-truck approval, register harvest, add farm, price alerts, alert preferences and notifications all write to the API. Screens support pull-to-refresh and show loading, error and empty states |

---

## Checks

```bash
# API: 112 tests. The 11 in tests/Feature/Database need Postgres (khetsetu_test on :5433) and skip otherwise.
cd apps/api && php artisan test

# One-time setup for the Postgres test database
docker compose -p khetsetu exec postgres psql -U khetsetu -c 'CREATE DATABASE khetsetu_test'

# Web
cd apps/web && npx eslint src && npm run build

# Mobile
cd apps/mobile && npx tsc --noEmit
```
