# KhetSetu

Connects expected harvests with real buyer demand before the harvest, and shows farmers what they take home after costs.
Requirements: [`docs/PRD_TRD.md`](docs/PRD_TRD.md). Design: `khetsetu.figcraft` (FigCraft).

## Layout

```
apps/
  api/      Laravel 13 — REST API (/api/v1, Sanctum) + Admin console (React + Inertia, /admin)
  web/      Next.js 16 — Buyer portal, FPO dashboard, Logistics, Operations
  mobile/   Expo SDK 58 (React Native) — Farmer app (EN / मराठी / हिंदी / বাংলা)
packages/
  tokens/   Design tokens from the FigCraft design system (TS + CSS/Tailwind v4)
design/
  assets/   Logo SVGs and generated app icons (exported from FigCraft)
docs/
docker-compose.yml   PostgreSQL 17 + PostGIS, Redis
```

| FigCraft page | Where it lives |
|---|---|
| Farmer app, Auth & onboarding (A1–A6), Marathi/Hindi/Bengali | `apps/mobile` |
| Buyer portal (B1–B12), web sign-in (W1) | `apps/web` → `/buyer`, `/login` |
| FPO dashboard (P1–P2) | `apps/web` → `/fpo` |
| Logistics (L1–L2) | `apps/web` → `/logistics` |
| Operations (O1–O2) | `apps/web` → `/operations` |
| Admin (AD1–AD8) | `apps/api` → `/admin` |
| 00 · Design System | `packages/tokens` |

## Run locally

```bash
# 1. Database + Redis (Postgres on host port 5433, Redis on 6380)
docker compose -p khetsetu up -d

# 2. API + Admin  → http://localhost:8000  (admin: admin@khetsetu.test / password)
cd apps/api
composer install && npm install
cp .env.example .env && php artisan key:generate   # first time only
php artisan migrate --seed
composer run dev            # or: php artisan serve + npm run dev

# 3. Web portals  → http://localhost:3000
cd apps/web && npm install && cp .env.example .env.local && npm run dev

# 4. Farmer app (Expo)
cd apps/mobile && npm install && cp .env.example .env && npx expo start
#   On a phone, set EXPO_PUBLIC_API_URL to your machine's LAN IP, e.g. http://192.168.1.10:8000/api/v1
```

OTP codes are written to `apps/api/storage/logs/laravel.log` until an SMS adapter is added (`OTP_LOG_ONLY=true`).

## What works today

- **API** (`apps/api/routes/api.php`, PRD §13.1 envelope):
  - Auth: `POST auth/otp/send`, `POST auth/otp/verify` (Sanctum token; reports an existing farmer profile so returning farmers skip onboarding), `GET auth/me`, `PATCH auth/profile`, `POST auth/logout`.
  - Catalogue: `GET crops`, `GET collection-hubs`, `GET market-prices?crop=TOM` (latest AGMARKNET modal per mandi, distance from the farm, net after costs), `POST price-alerts`, `POST net-return/calculate`.
  - Farmer app, all scoped to the signed-in farmer (409 until onboarding is done): `POST farmers/onboarding`, `GET farmer/dashboard`, `GET|POST farmer/farms`, `GET farmer/demand`, `GET|POST|PATCH harvest-forecasts`, `GET farmer/offers`, `GET farmer/offers/{id}`, `POST farmer/offers/{id}/accept` (honours `Idempotency-Key`; opens an order in `pending_confirmation` and reserves stock), `…/reject`, `…/counter`, `GET farmer/orders`, `GET farmer/orders/{number}/payout`, `GET farmer/shipments/{id}`, `POST farmer/shipments/{id}/respond`, `GET|PATCH farmer/preferences`.
  - Notifications: `GET notifications`, `POST notifications/{id}/read`, `POST notifications/read-all`.
  - Portal sign-in: `POST auth/login` (email + password, portal roles only, 14-day token; `auth/me` and login return the user's `workspaces`). Rate limited per account.
  - Buyer (`role:buyer`, prefix `buyer/`): `dashboard`, `delivery-locations`, `supply` (lots + forecasts within a radius of the DC, landed cost), `prices` (mandis vs pooled landed cost), `supply-forecast`, `demands` (list, create/post, show with matches + pool + cost estimate, `publish`, `match`, `pool`, `matches/{id}/accept-counter`), `orders` (`confirm`, `receive` with accepted kg + rejection reason, `dispute`), `shipments` (show, `quotes`, `book` = sign agreement + book truck), `agreements`.
  - FPO (`role:fpo_admin`, prefix `fpo/`): `overview`, `members`, `members/{farmer}/forecasts`.
  - Logistics (`role:logistics`, prefix `logistics/`): `loads`, `loads/{number}/quote`, `trips`, `trips/{number}`, `…/stops/{member}/weigh`, `…/depart`, `…/deliver`.
  - Operations (`role:operations,admin`, prefix `ops/`): `board`, `auto-pool`, `settlements`, `payout-batches` (simulated payout rail by default: `PAYOUTS_DRIVER=simulated`, UTRs start with `SIM`).
- **Schema** (`apps/api/database/migrations/2026_12_14_14*`, one migration per domain): PostGIS → organizations & hubs → catalogue & mandi prices → farmers/farms → buyers & demands → forecasts & produce lots → matches & responses → agreements & orders → logistics (shipments, quotes, events) → payments, payouts & disputes → platform (notifications, idempotency keys, settings, audit log). 57 tables, UUID keys, DECIMAL money/quantities, PostGIS `geography(Point,4326)` with GiST indexes, and ~50 PostgreSQL CHECK / partial-unique constraints for PRD §12.4 (no overselling, one lot-or-forecast per match, paid payouts need a UTR, one accepted quote per shipment, one default delivery location, unique payment references). Postgres-only DDL is skipped on sqlite (`App\Support\Database\Schema`). Models for every table live in `app/Models` (`matches` → `SupplyMatch`, since `match` is a PHP keyword).
- **Seeders**: `CatalogueSeeder` (crops, varieties, grades, mandis, price sources) and `SettingsSeeder` (matching weights, radius, TTLs) run everywhere. Only when `APP_ENV=local`, `DatabaseSeeder` also creates the admin user and runs `DemoSeeder` — the Nashik FPO, Sinnar hub, four farmers, three buyers, demands, matches, orders ORD-0142–0144, shared truck SHP-0142 and a paid payout batch, matching the FigCraft screens. Safe to re-run.
- **Domain**: `NetReturnCalculator` (integer paise math), `MatchScorer` (§14.4 weights in `config/khetsetu.php`), `OtpService` (hashed codes, expiry, attempt limit, rate limited), `DemandMatcher` (PostGIS radius search over verified lots and forecasts, scored offers to farmers), `MatchAcceptance`, `PoolService` (confirm pool → agreement + shipment; book quote → weight-based cost split), `TripService` (weigh, depart, deliver), `SettlementService` (receipt, deductions, disputes, payout batches).
- **Admin**: AD1 overview built from live DB counts; AD2–AD8 are stub pages.
- **Web**: every portal frame is built against the API: W1 sign-in; buyer B1 dashboard, B10 find produce, requirements + B3 post form with a live supply forecast, B2 matching & pooling, B11 orders (receipt, partial acceptance, disputes), B4 quotes & sign-and-book, B9 agreement, B5 shipment tracking, B12 market prices; FPO P1–P2; logistics L1–L2; operations O1–O2. The Sanctum token lives in an httpOnly cookie set by `src/app/api/session`; the browser calls Laravel only through the same-origin proxy `src/app/api/ks/[...path]` (mutations need the `x-ks-client` header), and `src/proxy.ts` sends visitors without a session to `/login`. Data is fetched with React Query (`src/lib/api.ts`, types in `src/lib/types.ts`).
  - Demo sign-in (local seed, password `password`): buyer `procurement@freshmart.test`, FPO `sachin@nashikagro.test`, logistics `dispatch@sahyadri.test`, operations `ops@khetsetu.test`. The demo walk-through: Sahyadri quotes SHP-0152 → FreshMart signs & books → Sahyadri weighs, departs, delivers → FreshMart confirms receipt → Ops pays the batch. Reset with `php artisan migrate:fresh --seed`.
- **Mobile**: every farmer-app frame is built (S1–S3 splash, A1–A6 onboarding, F1–F13) and reads live data through React Query (`src/lib/api.ts` for types and endpoints, `src/lib/queries.ts` for hooks). Accept, decline, counter-offer, shared-truck approval, register harvest, add farm, price alerts, alert preferences and notifications all write to the API. Screens support pull-to-refresh and show loading, error and empty states. A 401 sends the farmer back to sign-in. Times always show in IST.
  - Demo sign-in (local seed): phone `98220 41870` (Ramesh). The OTP is in `apps/api/storage/logs/laravel.log`. Run `php artisan migrate:fresh --seed` to reset the scenario after trying accept or counter.

## Checks

```bash
cd apps/api && php artisan test          # 86 tests; the 11 in tests/Feature/Database need Postgres (khetsetu_test on :5433) and skip otherwise
#   one-time: docker compose exec postgres psql -U khetsetu -c 'CREATE DATABASE khetsetu_test'
cd apps/web && npx eslint src && npm run build
cd apps/mobile && npx tsc --noEmit
```
# khetsetu
