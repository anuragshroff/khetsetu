# KHETSETU
## Product Requirements Document (PRD) & Technical Requirements Document (TRD)

**Product:** KhetSetu  
**Category:** Agricultural Technology / AgriTech  
**Market:** India  
**Product Type:** B2B2F (Business-to-Business-to-Farmer) agricultural coordination platform  
**Document Version:** 1.0  
**Status:** Proposed – Ready for discovery and engineering planning  
**Delivery Target:** 12–16 weeks for initial pilot  
**Technology:** Software-only  
**Primary Objective:** Connect agricultural supply with real market demand before harvest, improve selling decisions, and coordinate agricultural logistics.

---

# PART 1 — PRODUCT REQUIREMENTS DOCUMENT (PRD)

# 1. Executive Summary

## 1.1 Product Overview

KhetSetu is an agricultural supply-chain coordination platform designed to connect farmers, Farmer Producer Organizations (FPOs), wholesalers, retailers, restaurants, processors, and transportation providers.

The platform addresses a fundamental problem in Indian agriculture: the lack of coordination between expected agricultural production and actual market demand.

Farmers frequently make decisions about harvesting, selling, and transportation without having sufficient information about:

- Actual buyer requirements.
- Expected selling prices.
- Nearby market opportunities.
- Transportation costs.
- Available demand for their produce.
- Potential losses from unsold or delayed produce.

KhetSetu introduces a digital coordination layer that connects expected agricultural supply with buyer demand before harvesting.

Instead of functioning as another agricultural listing marketplace, the platform focuses on helping participants make better supply-chain decisions.

## 1.2 Product Vision

Build a connected agricultural ecosystem where farmers can understand market demand before harvesting, buyers can source produce more efficiently, and agricultural supply chains can operate with better transparency.

## 1.3 Mission

Reduce avoidable agricultural supply-chain inefficiencies by connecting production, demand, pricing, and transportation through accessible software.

## 1.4 Core Value Proposition

**For farmers:** Better selling decisions and access to potential buyers.

**For buyers:** More predictable agricultural sourcing.

**For FPOs:** Better coordination of member production and collective selling.

**For transport providers:** More efficient shipment utilization.

**For agricultural businesses:** Better visibility into supply and procurement.

---

# 2. Problem Definition

## 2.1 Primary Problem

Agricultural supply and market demand are often disconnected.

A farmer may produce hundreds or thousands of kilograms of a particular crop without knowing whether buyers in nearby markets need that quantity.

Meanwhile, buyers may struggle to source the required quantity, quality, and delivery schedule from multiple small farmers.

This creates several problems:

1. Farmers struggle to identify suitable buyers.
2. Buyers spend time sourcing agricultural produce.
3. Small farmers have limited bargaining power.
4. Transportation can become expensive for smaller shipments.
5. Produce may remain unsold.
6. Farmers may select markets based on selling price without considering total selling costs.
7. Harvest planning is often disconnected from confirmed demand.

## 2.2 Problem Statement

There is a need for a reliable, accessible, and geographically aware platform that coordinates agricultural supply and buyer demand before harvesting while helping farmers understand expected net selling returns.

## 2.3 Target Problems and Solutions

| Problem | Proposed solution |
|---|---|
| No advance buyer visibility | Pre-harvest demand matching |
| Unclear selling opportunities | Market and buyer comparison |
| High transportation costs | Collective shipment coordination |
| Unsold produce | Demand-aware harvest planning |
| Inconsistent market information | Source-tracked price intelligence |
| Fragmented procurement | Centralized buyer dashboard |
| Difficult digital onboarding | Regional-language and assisted onboarding |

## 2.4 Existing Infrastructure

KhetSetu must complement existing agricultural infrastructure.

Relevant Indian initiatives and platforms include:

- e-NAM – National Agriculture Market.
- AGMARKNET – Agricultural market price information.
- FPO promotion and development initiatives.
- Existing agricultural procurement and trading platforms.

KhetSetu should not duplicate their primary functionality.

Its primary differentiation is the coordination of expected supply, buyer demand, selling economics, and logistics.

External integration must depend on officially available interfaces, permissions, licensing, and data-access conditions.

---

# 3. Product Objectives

## 3.1 Primary Objectives

1. Connect farmers with genuine agricultural buyers.
2. Allow farmers to publish expected harvest information.
3. Allow buyers to publish future procurement requirements.
4. Match supply and demand using configurable rules.
5. Calculate estimated net selling returns.
6. Coordinate combined shipments from nearby farmers.
7. Improve visibility into agricultural transactions.
8. Make the platform accessible to users with limited digital literacy.

## 3.2 Secondary Objectives

- Develop agricultural demand intelligence.
- Build historical crop and market-price datasets.
- Improve procurement planning.
- Support FPO operations.
- Provide agricultural supply-chain analytics.
- Expand into additional agricultural regions.

## 3.3 Non-Goals for MVP

The first release will not attempt to:

- Replace e-NAM.
- Become a national agricultural trading exchange.
- Guarantee crop prices.
- Guarantee buyer purchases.
- Provide automatic crop disease diagnosis.
- Predict exact crop yields.
- Provide satellite-based agricultural intelligence.
- Operate physical warehouses.
- Own transportation fleets.
- Hold customer funds.
- Replace agricultural insurance providers.

---

# 4. Target Users and Personas

## 4.1 Farmer

**Description:** Individual agricultural producer.

**Primary needs:**
- Register farms and crops.
- Enter expected harvest quantities.
- Discover potential buyers.
- Compare estimated net returns.
- Receive order notifications.
- Track collection and delivery.

**Technical limitations to consider:**
- Limited typing ability.
- Unstable internet connectivity.
- Preference for local languages.
- Shared or low-end smartphones.
- Limited familiarity with complex applications.

## 4.2 FPO Administrator

**Description:** Organization coordinating multiple farmers.

**Primary needs:**
- Register members.
- Manage member farms.
- Collect harvest forecasts.
- Aggregate available supply.
- View buyer requirements.
- Coordinate shipments.
- Monitor transactions.

## 4.3 Buyer

**Description:** Wholesaler, retailer, restaurant, processor, or institutional purchaser.

**Primary needs:**
- Publish procurement requirements.
- Find available agricultural supply.
- Compare suppliers.
- Review estimated delivery costs.
- Confirm purchase orders.
- Track fulfillment.

## 4.4 Logistics Provider

**Description:** Individual transporter or transportation business.

**Primary needs:**
- View shipment requirements.
- Submit transportation quotations.
- Coordinate pickup.
- Track delivery.
- Record transportation charges.

## 4.5 Platform Administrator

**Primary needs:**
- Verify accounts.
- Manage platform operations.
- Review suspicious activities.
- Manage disputes.
- Monitor transactions.
- Configure platform rules.
- Review analytics.

---

# 5. Product Scope

## 5.1 Platform Components

KhetSetu will contain five primary interfaces.

| Application | Target users |
|---|---|
| Farmer PWA | Farmers |
| Buyer Dashboard | Buyers |
| FPO Dashboard | FPO administrators |
| Logistics Dashboard | Transport providers |
| Admin Dashboard | Platform operators |

The initial release should prioritize the Farmer PWA, Buyer Dashboard, and Admin Dashboard.

The FPO and logistics interfaces can initially operate through role-based access to the main dashboard.

## 5.2 Product Modules

### Module A: Authentication and User Management

Features:
- Phone-number registration.
- OTP verification.
- User profile management.
- Role-based permissions.
- Account verification.
- Account suspension.
- Password or secure session management.

Supported roles:

- Farmer.
- FPO administrator.
- Buyer.
- Logistics provider.
- Platform administrator.

### Module B: Farmer Management

Features:
- Farmer profile.
- Farm registration.
- Farm location.
- Land area.
- Crop catalogue.
- Cultivation details.
- Harvest forecasts.
- Produce listings.
- Historical transactions.

### Module C: Harvest Forecasting

Farmers can create future harvest records.

Required information:

- Crop.
- Variety, if known.
- Expected quantity.
- Expected harvest date.
- Expected quality or grade.
- Farm location.
- Additional notes.

Harvest forecasts must remain separate from confirmed available produce.

A forecast is an estimate, not a commitment to sell.

### Module D: Produce Management

Features:
- Create produce listings.
- Update quantity.
- Update availability.
- Set indicative asking price.
- Specify quality.
- Specify collection location.
- Upload photographs.
- Mark produce as unavailable.

Listing statuses:

- Draft.
- Forecasted.
- Available.
- Partially Reserved.
- Fully Reserved.
- Sold.
- Expired.
- Cancelled.

### Module E: Buyer Demand Management

Buyers can create procurement requests.

Required information:

- Crop.
- Required quantity.
- Minimum quality.
- Delivery location.
- Required delivery date.
- Maximum acceptable price.
- Packaging requirements.
- Additional conditions.

Demand statuses:

- Draft.
- Published.
- Matching.
- Partially Fulfilled.
- Fulfilled.
- Expired.
- Cancelled.

### Module F: Supply-Demand Matching

The platform compares agricultural supply with buyer demand.

Matching factors:

1. Crop compatibility.
2. Quantity compatibility.
3. Quality compatibility.
4. Geographic distance.
5. Harvest availability.
6. Delivery schedule.
7. Expected net return.
8. Buyer and seller reliability.

The matching engine generates recommendations, not automatic purchase commitments.

### Module G: Market Price Intelligence

Features:

- Market-price records.
- Market selection.
- Crop-price history.
- Price comparisons.
- Source identification.
- Last-updated timestamps.
- Price reliability indicators.

Price data must clearly identify whether it represents modal, minimum, maximum, negotiated, or estimated prices.

### Module H: Net Return Calculator

The calculator estimates how much a farmer may retain after selling costs.

Formula:

Net Return = Expected Sale Revenue - Total Selling Costs

Total Selling Costs may include:

- Transportation.
- Loading.
- Unloading.
- Packaging.
- Market charges.
- Handling.
- Other applicable costs.

Example:

| Item | Value |
|---|---:|
| Quantity | 500 kg |
| Selling price | ₹22/kg |
| Gross revenue | ₹11,000 |
| Transportation | ₹1,000 |
| Handling | ₹300 |
| Packaging | ₹200 |
| Estimated net return | ₹9,500 |

Estimated net return per kg = ₹19.

The platform must display assumptions and must not represent estimates as guaranteed earnings.

### Module I: Logistics Coordination

Features:

- Shipment creation.
- Pickup location.
- Delivery location.
- Quantity aggregation.
- Transport quotations.
- Shipment grouping.
- Delivery scheduling.
- Shipment tracking.
- Delivery confirmation.

### Module J: Order Management

Features:

- Create purchase orders.
- Confirm quantities.
- Record negotiated prices.
- Specify payment terms.
- Track order status.
- Record accepted and rejected quantities.
- Record delivery confirmation.
- Maintain transaction history.

Order statuses:

- Pending Confirmation.
- Confirmed.
- Preparing.
- Ready for Pickup.
- Picked Up.
- In Transit.
- Delivered.
- Partially Delivered.
- Completed.
- Disputed.
- Cancelled.

### Module K: Notifications

Channels:

- In-app notifications.
- SMS.
- WhatsApp, where permitted and integrated.
- Email for business users.

Events:

- New buyer demand.
- New supply match.
- Order confirmation.
- Order cancellation.
- Shipment assignment.
- Pickup reminder.
- Delivery confirmation.
- Payment-status update.

### Module L: Administrative Management

Features:

- User verification.
- Buyer verification.
- FPO management.
- Crop catalogue management.
- Listing moderation.
- Order monitoring.
- Dispute management.
- Market-price source management.
- Analytics.
- Platform configuration.

---

# 6. Detailed User Journeys

## 6.1 Farmer Registration

1. Farmer opens the application.
2. Selects preferred language.
3. Enters mobile number.
4. Verifies OTP.
5. Selects farmer account.
6. Enters personal and farm information.
7. Adds farm location.
8. Selects crops.
9. Completes registration.
10. Receives access to the farmer dashboard.

## 6.2 Create Harvest Forecast

1. Farmer selects Add Harvest Forecast.
2. Selects crop.
3. Enters expected quantity.
4. Selects expected harvest date.
5. Adds quality information.
6. Confirms farm location.
7. Submits forecast.
8. Platform makes the forecast eligible for future matching.

## 6.3 Buyer Creates Demand

1. Buyer signs in.
2. Selects Create Requirement.
3. Selects crop.
4. Enters quantity.
5. Selects quality requirements.
6. Enters delivery location.
7. Specifies delivery date.
8. Enters price constraints.
9. Publishes requirement.
10. Matching engine evaluates available supply.

## 6.4 Farmer Receives Match

1. Matching engine identifies a suitable demand.
2. Farmer receives a notification.
3. Farmer views buyer details and requirements.
4. Farmer reviews estimated net return.
5. Farmer accepts, rejects, or negotiates.
6. Buyer reviews the response.
7. Both parties confirm the transaction.
8. Platform creates an order.

## 6.5 Combined Shipment

1. Multiple farmers have compatible confirmed orders.
2. Logistics engine identifies compatible shipment opportunities.
3. Platform proposes a consolidated shipment.
4. Farmers and buyers review the proposal.
5. Transport provider submits a quotation.
6. Authorized participants approve the arrangement.
7. Shipment is created.
8. Pickup and delivery are tracked.

---

# 7. Functional Requirements

| ID | Requirement | Priority |
|---|---|---|
| FR-001 | Phone registration and OTP | P0 |
| FR-002 | Role-based access | P0 |
| FR-003 | Farmer profile management | P0 |
| FR-004 | Farm location registration | P0 |
| FR-005 | Crop catalogue | P0 |
| FR-006 | Harvest forecasting | P0 |
| FR-007 | Produce listing | P0 |
| FR-008 | Buyer demand creation | P0 |
| FR-009 | Supply-demand matching | P0 |
| FR-010 | Net-return calculator | P0 |
| FR-011 | Order management | P0 |
| FR-012 | In-app notifications | P0 |
| FR-013 | Administrative verification | P0 |
| FR-014 | Market-price history | P1 |
| FR-015 | Shipment grouping | P1 |
| FR-016 | Transport quotations | P1 |
| FR-017 | Regional-language voice entry | P1 |
| FR-018 | WhatsApp notifications | P1 |
| FR-019 | Advanced demand forecasting | P2 |
| FR-020 | Machine-learning recommendations | P2 |

Priority definitions:

- P0: Required for initial pilot.
- P1: Important after core workflow validation.
- P2: Future development.

---

# 8. Non-Functional Requirements

## Performance

- Standard API response target: under 500 ms at the 95th percentile for ordinary cached or indexed operations.
- Matching calculations should execute asynchronously when workloads become large.
- Initial dashboard should load within 3 seconds on a reasonable mobile connection.
- Pagination must be used for large datasets.

## Availability

- Initial target: 99.5% monthly application availability.
- Database backups must run automatically.
- Deployment must support recovery from application failure.

## Scalability

The architecture should support:

- Multiple agricultural regions.
- Multiple FPOs.
- Multiple buyer organizations.
- Multiple crop categories.
- Increased transaction volumes.
- Additional external data sources.

## Accessibility

- Mobile-first user experience.
- Low-bandwidth operation.
- Regional-language support.
- Clear typography.
- Large touch targets.
- Simple forms.
- Appropriate error messages.

## Reliability

- Prevent duplicate order creation.
- Prevent overselling reserved quantities.
- Preserve transaction history.
- Use idempotency for sensitive operations.
- Track external integration failures.

---

# PART 2 — TECHNICAL REQUIREMENTS DOCUMENT (TRD)

# 9. Technology Stack

## 9.1 Frontend

**Framework:** Next.js  
**Language:** TypeScript  
**Styling:** Tailwind CSS  
**UI:** Reusable component system  
**Forms:** React Hook Form  
**Validation:** Zod  
**Data Fetching:** TanStack Query  
**PWA:** Service Worker and Web App Manifest

Responsibilities:

- Farmer interface.
- Buyer dashboard.
- FPO dashboard.
- Logistics dashboard.
- Administrative interface.

The initial farmer experience should be installable as a PWA.

## 9.2 Backend

**Framework:** Laravel 13  
**Language:** PHP  
**Architecture:** Modular Monolith  
**API Style:** REST API  
**Authentication:** Secure token/session-based authentication  
**Authorization:** Policies and role-based access control

The backend should remain a modular monolith during the initial product phase.

Do not introduce microservices until a measurable scaling or organizational requirement justifies them.

## 9.3 Database

**Primary Database:** PostgreSQL  
**Geospatial Extension:** PostGIS

Reasons:

- Relational data integrity.
- Transaction safety.
- Geographic search.
- Complex matching queries.
- Historical analytical queries.

## 9.4 Cache and Queues

Redis will be used for:

- API caching.
- Queue processing.
- Rate limiting.
- Temporary matching results.
- Distributed locks where necessary.

Laravel Queue will process:

- Notifications.
- Matching jobs.
- Market-price synchronization.
- Shipment recommendations.
- Report generation.

## 9.5 Infrastructure

Initial deployment:

- Linux VPS.
- Docker.
- Nginx.
- PHP-FPM.
- PostgreSQL.
- Redis.
- Next.js application.
- Scheduled background workers.
- Automated backups.

Object storage can be introduced when image volume or deployment requirements justify it.

---

# 10. System Architecture

## 10.1 High-Level Architecture

```mermaid
flowchart TD
    F[Farmer PWA]
    B[Buyer Dashboard]
    O[FPO Dashboard]
    L[Logistics Dashboard]
    A[Admin Dashboard]

    F --> API[Laravel REST API]
    B --> API
    O --> API
    L --> API
    A --> API

    API --> AUTH[Authentication and RBAC]
    API --> CORE[Core Business Modules]

    CORE --> FARM[Farmer Management]
    CORE --> SUPPLY[Supply Management]
    CORE --> DEMAND[Demand Management]
    CORE --> MATCH[Matching Engine]
    CORE --> PRICE[Price Intelligence]
    CORE --> ORDER[Order Management]
    CORE --> LOG[Logistics Management]

    FARM --> DB[(PostgreSQL + PostGIS)]
    SUPPLY --> DB
    DEMAND --> DB
    MATCH --> DB
    PRICE --> DB
    ORDER --> DB
    LOG --> DB

    CORE --> REDIS[(Redis)]
    REDIS --> QUEUE[Background Workers]

    QUEUE --> NOTIFY[Notification Services]
    QUEUE --> EXT[External Data Adapters]
```

## 10.2 Architectural Principles

1. Modular business domains.
2. API-first architecture.
3. Strict role-based access.
4. Database-level transaction safety.
5. Asynchronous processing for expensive tasks.
6. External integrations isolated through adapters.
7. Auditable financial and transaction records.
8. Geospatial queries handled by PostGIS.
9. No dependency on AI for deterministic business operations.

---

# 11. Backend Module Structure

Recommended Laravel structure:

```text
app/
├── Domain/
│   ├── Identity/
│   │   ├── Models/
│   │   ├── Services/
│   │   └── Policies/
│   │
│   ├── Farmers/
│   ├── Farms/
│   ├── Crops/
│   ├── Harvests/
│   ├── Produce/
│   ├── Buyers/
│   ├── Demand/
│   ├── Matching/
│   ├── Pricing/
│   ├── Orders/
│   ├── Logistics/
│   ├── Payments/
│   ├── Notifications/
│   ├── Organizations/
│   ├── Analytics/
│   └── Administration/
│
├── Http/
│   ├── Controllers/
│   ├── Middleware/
│   ├── Requests/
│   └── Resources/
│
├── Jobs/
├── Events/
├── Listeners/
├── Notifications/
├── Policies/
└── Providers/

database/
├── migrations/
├── seeders/
└── factories/

routes/
├── api.php
└── web.php

tests/
├── Feature/
├── Unit/
└── Integration/
```

Each domain should own its business logic and expose explicit services or actions to other domains.

Controllers must not contain complex business calculations.

---

# 12. Database Architecture

## 12.1 Database Conventions

- Primary keys: UUID.
- Timestamps: UTC.
- Currency: INR.
- Monetary values: DECIMAL, never floating-point.
- Quantities: DECIMAL with explicit units.
- Foreign keys: Required wherever applicable.
- Soft deletion: Only where appropriate.
- Audit history: Required for critical business records.

## 12.2 Core Tables

### users

| Column | Type |
|---|---|
| id | UUID |
| name | VARCHAR |
| phone | VARCHAR |
| email | VARCHAR NULL |
| password | VARCHAR NULL |
| status | VARCHAR |
| preferred_language | VARCHAR |
| phone_verified_at | TIMESTAMP NULL |
| created_at | TIMESTAMP |
| updated_at | TIMESTAMP |

### user_roles

| Column | Type |
|---|---|
| id | UUID |
| user_id | UUID |
| role | VARCHAR |
| organization_id | UUID NULL |

### farmer_profiles

| Column | Type |
|---|---|
| id | UUID |
| user_id | UUID |
| farmer_code | VARCHAR |
| verification_status | VARCHAR |
| village | VARCHAR |
| district | VARCHAR |
| state | VARCHAR |
| pincode | VARCHAR |

### farms

| Column | Type |
|---|---|
| id | UUID |
| farmer_id | UUID |
| name | VARCHAR |
| area | DECIMAL |
| area_unit | VARCHAR |
| latitude | DECIMAL |
| longitude | DECIMAL |
| location | GEOGRAPHY |
| village | VARCHAR |
| district | VARCHAR |
| state | VARCHAR |

### crops

| Column | Type |
|---|---|
| id | UUID |
| name | VARCHAR |
| category | VARCHAR |
| scientific_name | VARCHAR NULL |
| default_unit | VARCHAR |
| active | BOOLEAN |

### harvest_forecasts

| Column | Type |
|---|---|
| id | UUID |
| farmer_id | UUID |
| farm_id | UUID |
| crop_id | UUID |
| variety | VARCHAR NULL |
| expected_quantity | DECIMAL |
| quantity_unit | VARCHAR |
| expected_harvest_date | DATE |
| estimated_quality | VARCHAR NULL |
| status | VARCHAR |
| notes | TEXT NULL |

### produce_lots

| Column | Type |
|---|---|
| id | UUID |
| farmer_id | UUID |
| farm_id | UUID |
| crop_id | UUID |
| harvest_forecast_id | UUID NULL |
| available_quantity | DECIMAL |
| reserved_quantity | DECIMAL |
| sold_quantity | DECIMAL |
| unit | VARCHAR |
| quality_grade | VARCHAR NULL |
| asking_price | DECIMAL NULL |
| available_from | DATE |
| expires_at | TIMESTAMP NULL |
| status | VARCHAR |

### buyer_profiles

| Column | Type |
|---|---|
| id | UUID |
| user_id | UUID |
| business_name | VARCHAR |
| business_type | VARCHAR |
| verification_status | VARCHAR |
| address | TEXT |
| location | GEOGRAPHY |

### buyer_demands

| Column | Type |
|---|---|
| id | UUID |
| buyer_id | UUID |
| crop_id | UUID |
| required_quantity | DECIMAL |
| fulfilled_quantity | DECIMAL |
| unit | VARCHAR |
| minimum_quality | VARCHAR NULL |
| maximum_price | DECIMAL NULL |
| delivery_date | DATE |
| delivery_location | GEOGRAPHY |
| status | VARCHAR |

### market_prices

| Column | Type |
|---|---|
| id | UUID |
| crop_id | UUID |
| market_id | UUID |
| minimum_price | DECIMAL NULL |
| maximum_price | DECIMAL NULL |
| modal_price | DECIMAL NULL |
| price_type | VARCHAR |
| currency | VARCHAR |
| source_id | UUID |
| observed_at | TIMESTAMP |
| fetched_at | TIMESTAMP |

### price_sources

| Column | Type |
|---|---|
| id | UUID |
| name | VARCHAR |
| source_type | VARCHAR |
| source_url | TEXT NULL |
| update_frequency | VARCHAR NULL |
| active | BOOLEAN |

### matches

| Column | Type |
|---|---|
| id | UUID |
| produce_lot_id | UUID |
| buyer_demand_id | UUID |
| match_score | DECIMAL |
| suggested_quantity | DECIMAL |
| estimated_net_price | DECIMAL NULL |
| status | VARCHAR |
| generated_at | TIMESTAMP |

### orders

| Column | Type |
|---|---|
| id | UUID |
| order_number | VARCHAR |
| buyer_id | UUID |
| farmer_id | UUID |
| total_quantity | DECIMAL |
| unit | VARCHAR |
| unit_price | DECIMAL |
| gross_amount | DECIMAL |
| estimated_costs | DECIMAL |
| final_amount | DECIMAL NULL |
| payment_terms | VARCHAR |
| status | VARCHAR |
| confirmed_at | TIMESTAMP NULL |
| completed_at | TIMESTAMP NULL |

### order_items

| Column | Type |
|---|---|
| id | UUID |
| order_id | UUID |
| produce_lot_id | UUID |
| quantity | DECIMAL |
| unit_price | DECIMAL |
| subtotal | DECIMAL |

### shipments

| Column | Type |
|---|---|
| id | UUID |
| shipment_number | VARCHAR |
| origin_location | GEOGRAPHY |
| destination_location | GEOGRAPHY |
| total_quantity | DECIMAL |
| transport_provider_id | UUID NULL |
| transport_cost | DECIMAL NULL |
| pickup_date | TIMESTAMP |
| expected_delivery | TIMESTAMP NULL |
| status | VARCHAR |

### shipment_members

| Column | Type |
|---|---|
| id | UUID |
| shipment_id | UUID |
| order_id | UUID |
| farmer_id | UUID |
| allocated_quantity | DECIMAL |
| allocated_cost | DECIMAL |

### payments

| Column | Type |
|---|---|
| id | UUID |
| order_id | UUID |
| amount | DECIMAL |
| currency | VARCHAR |
| payment_method | VARCHAR NULL |
| payment_reference | VARCHAR NULL |
| status | VARCHAR |
| paid_at | TIMESTAMP NULL |

### audit_logs

| Column | Type |
|---|---|
| id | UUID |
| actor_id | UUID NULL |
| entity_type | VARCHAR |
| entity_id | UUID |
| action | VARCHAR |
| previous_values | JSONB NULL |
| new_values | JSONB NULL |
| ip_address | VARCHAR NULL |
| created_at | TIMESTAMP |

## 12.3 Additional Tables

Production implementation should also include:

- organizations.
- organization_members.
- markets.
- transport_providers.
- buyer_demand_responses.
- order_status_history.
- shipment_events.
- price_history_imports.
- notifications.
- notification_preferences.
- disputes.
- listing_images.
- verification_documents.
- idempotency_keys.
- system_settings.

## 12.4 Database Constraints

Critical constraints:

1. Reserved quantity cannot exceed available quantity.
2. Sold quantity cannot exceed confirmed available quantity.
3. An order must have at least one order item.
4. Quantities must be positive.
5. Prices cannot be negative.
6. A completed order cannot be silently deleted.
7. An order cannot be confirmed without valid buyer and seller records.
8. A shipment cannot allocate more quantity than its confirmed order quantities.

Use database transactions and appropriate row-level locking when reserving produce.

---

# 13. API Specification

## 13.1 API Conventions

Base URL:

`/api/v1`

Format: JSON.

Authentication: Bearer token or secure session, depending on client.

Standard response:

```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {},
  "meta": {}
}
```

Error response:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": {
    "quantity": [
      "Quantity must be greater than zero."
    ]
  }
}
```

## 13.2 Authentication APIs

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /auth/otp/send | Send OTP |
| POST | /auth/otp/verify | Verify OTP |
| POST | /auth/logout | Logout |
| GET | /auth/me | Current user |
| PATCH | /auth/profile | Update profile |

## 13.3 Farmer APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /farmers/profile | Farmer profile |
| PUT | /farmers/profile | Update farmer profile |
| GET | /farms | List farms |
| POST | /farms | Create farm |
| PATCH | /farms/{id} | Update farm |
| GET | /crops | Crop catalogue |
| POST | /harvest-forecasts | Create forecast |
| GET | /harvest-forecasts | List forecasts |
| PATCH | /harvest-forecasts/{id} | Update forecast |
| POST | /produce-lots | Create produce listing |
| GET | /produce-lots | List produce |
| PATCH | /produce-lots/{id} | Update listing |

## 13.4 Buyer APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /buyers/profile | Buyer profile |
| PUT | /buyers/profile | Update profile |
| POST | /buyer-demands | Create demand |
| GET | /buyer-demands | List demands |
| GET | /buyer-demands/{id} | Demand details |
| PATCH | /buyer-demands/{id} | Update demand |
| GET | /buyer-demands/{id}/matches | View matches |

## 13.5 Matching APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /matches | List current matches |
| GET | /matches/{id} | Match details |
| POST | /matches/{id}/accept | Accept opportunity |
| POST | /matches/{id}/reject | Reject opportunity |
| POST | /matches/{id}/negotiate | Submit proposal |
| POST | /matching/recalculate | Authorized recalculation |

## 13.6 Pricing APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /market-prices | Current market prices |
| GET | /market-prices/history | Historical prices |
| POST | /net-return/calculate | Calculate net return |
| GET | /markets | Market catalogue |

## 13.7 Order APIs

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /orders | Create order |
| GET | /orders | List orders |
| GET | /orders/{id} | Order details |
| POST | /orders/{id}/confirm | Confirm order |
| POST | /orders/{id}/cancel | Cancel order |
| POST | /orders/{id}/delivery-confirm | Confirm delivery |
| GET | /orders/{id}/history | Order history |

## 13.8 Logistics APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /shipments | List shipments |
| POST | /shipments/proposals | Generate grouping proposal |
| POST | /shipments | Create shipment |
| GET | /shipments/{id} | Shipment details |
| POST | /shipments/{id}/assign | Assign transporter |
| POST | /shipments/{id}/events | Record shipment event |

## 13.9 Example: Create Harvest Forecast

Request:

```http
POST /api/v1/harvest-forecasts
Authorization: Bearer TOKEN
Content-Type: application/json
```

```json
{
  "farm_id": "UUID",
  "crop_id": "UUID",
  "variety": "Local Tomato",
  "expected_quantity": 800,
  "quantity_unit": "kg",
  "expected_harvest_date": "2027-01-15",
  "estimated_quality": "A"
}
```

Response:

```json
{
  "success": true,
  "message": "Harvest forecast created",
  "data": {
    "id": "UUID",
    "status": "forecasted",
    "expected_quantity": 800,
    "quantity_unit": "kg"
  }
}
```

## 13.10 Example: Buyer Demand

Request:

```http
POST /api/v1/buyer-demands
```

```json
{
  "crop_id": "UUID",
  "required_quantity": 500,
  "unit": "kg",
  "minimum_quality": "A",
  "maximum_price": 25,
  "delivery_date": "2027-01-18",
  "delivery_location": {
    "latitude": 22.5726,
    "longitude": 88.3639
  }
}
```

Response:

```json
{
  "success": true,
  "message": "Buyer requirement published",
  "data": {
    "id": "UUID",
    "status": "published"
  }
}
```

## 13.11 Example: Net Return Calculation

Request:

```http
POST /api/v1/net-return/calculate
```

```json
{
  "quantity": 500,
  "unit_price": 22,
  "transport_cost": 1000,
  "handling_cost": 300,
  "packaging_cost": 200,
  "other_costs": 0
}
```

Response:

```json
{
  "success": true,
  "data": {
    "gross_revenue": 11000,
    "total_costs": 1500,
    "estimated_net_return": 9500,
    "estimated_net_per_kg": 19
  }
}
```

All calculation endpoints must validate units, currency, and permitted decimal precision.

---

# 14. Matching Engine Specification

## 14.1 Objective

Find suitable buyer-demand opportunities for available and expected agricultural supply.

## 14.2 Matching Pipeline

Step 1: Identify compatible crop.

Step 2: Check quantity availability.

Step 3: Check quality requirements.

Step 4: Check harvest and delivery dates.

Step 5: Calculate geographic distance.

Step 6: Estimate transportation costs.

Step 7: Calculate expected net return.

Step 8: Generate ranking.

Step 9: Present recommendations.

Step 10: Obtain human confirmation.

## 14.3 Eligibility Rules

A candidate match is eligible only when:

- Crop is compatible.
- Listing is active or forecast is eligible.
- Quantity is positive.
- Delivery window is compatible.
- Quality requirements are satisfied or explicitly marked as uncertain.
- Buyer demand remains active.
- Geographic information is available or a manual location check is possible.

Forecast-based matches must be labelled as provisional.

## 14.4 Ranking Formula

Initial ranking:

S = 0.30Q + 0.25D + 0.20T + 0.15P + 0.10R

Where:

- Q = Quantity compatibility.
- D = Delivery-date compatibility.
- T = Transportation suitability.
- P = Expected net-price advantage.
- R = Reliability score.

Each input is normalized to a scale of 0–100.

The formula is a configurable initial heuristic, not a scientifically validated prediction model.

## 14.5 Quantity Compatibility

Example:

Buyer demand: 500 kg.

Farmer supply: 300 kg.

Quantity compatibility:

300 / 500 × 100 = 60.

The platform may propose partial fulfillment if the buyer allows multiple suppliers.

## 14.6 Geographic Matching

PostGIS should support radius-based matching.

Example SQL:

```sql
SELECT
    id,
    ST_Distance(
        location,
        ST_SetSRID(
            ST_MakePoint(:longitude, :latitude),
            4326
        )::geography
    ) AS distance_meters
FROM farms
WHERE ST_DWithin(
    location,
    ST_SetSRID(
        ST_MakePoint(:longitude, :latitude),
        4326
    )::geography,
    :radius_meters
);
```

Distance is a preliminary geographic estimate. Actual road distance and transportation costs must be obtained separately.

## 14.7 Net-Return Ranking

The system should calculate:

Estimated Net Revenue = Gross Revenue - Estimated Selling Costs.

When comparing different buyers, use equivalent quantities and consistent assumptions.

Do not recommend a buyer purely because the offered price is higher.

## 14.8 Matching Frequency

Initial approach:

- Trigger matching when new supply is published.
- Trigger matching when buyer demand is published.
- Recalculate when relevant quantity, quality, or date changes.
- Run scheduled reconciliation jobs.
- Expire obsolete recommendations.

---

# 15. Shipment Grouping Engine

## 15.1 Objective

Combine compatible orders from nearby farmers to reduce transportation inefficiency.

## 15.2 Grouping Conditions

- Similar delivery destination.
- Compatible pickup dates.
- Compatible crop or packaging.
- Compatible quality requirements.
- Vehicle capacity.
- Confirmed orders.
- Agreed cost allocation.

## 15.3 Initial Algorithm

1. Retrieve eligible confirmed orders.
2. Group orders by delivery region.
3. Group by delivery window.
4. Identify nearby pickup points.
5. Calculate combined quantity.
6. Check vehicle capacity.
7. Estimate route distance.
8. Generate shipment proposal.
9. Obtain participant approval.
10. Create shipment.

The initial implementation can use a greedy grouping algorithm.

More sophisticated vehicle-routing optimization can be introduced later.

## 15.4 Cost Allocation

The system should support configurable allocation methods:

- Weight-based.
- Volume-based.
- Fixed allocation.
- Negotiated allocation.

The selected allocation method must be visible to all participating parties before shipment confirmation.

---

# 16. Market Price Intelligence

## 16.1 Data Sources

Potential sources:

- AGMARKNET.
- e-NAM, subject to permitted access.
- Official agricultural market publications.
- Verified market operators.
- Manually verified market submissions.

## 16.2 Data Processing

Each imported price record must retain:

- Source.
- Crop.
- Market.
- Price type.
- Currency.
- Unit.
- Observation timestamp.
- Retrieval timestamp.
- Data quality status.

## 16.3 Price Freshness

Prices must not be presented as live unless the underlying source actually provides live updates.

Every price should display:

- Source name.
- Observation date.
- Retrieval date.
- Price category.
- Freshness status.

## 16.4 Price Comparison

Users should be able to compare:

- Nearby markets.
- Historical prices.
- Current available market data.
- Expected selling price.
- Estimated transportation costs.
- Estimated net returns.

---

# 17. Notification Architecture

Notifications should be event-driven.

Events include:

```text
FarmerRegistered
HarvestForecastCreated
ProduceLotPublished
BuyerDemandPublished
MatchGenerated
MatchAccepted
NegotiationSubmitted
OrderConfirmed
OrderCancelled
ShipmentProposed
ShipmentConfirmed
ShipmentPickedUp
ShipmentDelivered
PaymentStatusUpdated
```

Processing:

1. Business event occurs.
2. Event is recorded.
3. Listener creates notification job.
4. Notification preferences are checked.
5. Appropriate channel is selected.
6. Message is sent.
7. Delivery result is recorded.

Notification failures must not roll back successful orders or transactions.

---

# 18. Security Requirements

## 18.1 Authentication

- OTP verification with expiry.
- Rate limiting.
- Secure session handling.
- Token revocation.
- Login abuse detection.
- Optional stronger authentication for administrators.

## 18.2 Authorization

Use role-based access control combined with resource-level policies.

Examples:

- Farmers can edit their own farms.
- Buyers can edit their own demands.
- Farmers can view their own orders.
- Buyers can view their own orders.
- FPO administrators can access only authorized organizational members.
- Administrators can perform privileged operations with audit logging.

## 18.3 Data Protection

- HTTPS everywhere.
- Encryption for sensitive stored data.
- Secure environment-variable management.
- Database access restrictions.
- Secure backups.
- File upload validation.
- Sensitive-data redaction in logs.

## 18.4 API Security

- Rate limiting.
- Input validation.
- SQL injection prevention.
- XSS protection.
- CSRF protection where applicable.
- Authorization on every protected resource.
- Request-size limits.
- Idempotency for critical operations.

## 18.5 Privacy

The platform must:

- Collect only necessary personal information.
- Obtain appropriate consent.
- Explain data usage.
- Provide account and data-access mechanisms.
- Define retention policies.
- Support applicable Indian data-protection obligations, including the Digital Personal Data Protection Act and applicable rules.

## 18.6 Transaction Security

Order creation and inventory reservation must use database transactions.

Example:

```php
DB::transaction(function () use ($lot, $quantity) {
    $lockedLot = ProduceLot::query()
        ->lockForUpdate()
        ->findOrFail($lot->id);

    $available = $lockedLot->available_quantity
        - $lockedLot->reserved_quantity
        - $lockedLot->sold_quantity;

    if ($available < $quantity) {
        throw new InsufficientProduceException();
    }

    $lockedLot->increment(
        'reserved_quantity',
        $quantity
    );

    // Create order and order items here.
});
```

Production code must additionally validate unit consistency, reservation expiry, authorization, and idempotency.

---

# 19. External Integrations

| Integration | Purpose | Priority |
|---|---|---|
| AGMARKNET | Market price information | P0/P1 |
| e-NAM | Market information or authorized integration | P1 |
| OpenStreetMap | Map and geographic information | P0 |
| Routing provider | Road-distance estimates | P1 |
| SMS provider | OTP and notifications | P0 |
| WhatsApp Business | Notifications | P1 |
| Payment gateway | Payment integration | P1 |
| Weather data provider | Weather context | P2 |

Integrations must be implemented using separate adapters.

Example:

```text
Integrations/
├── MarketData/
│   ├── Contracts/
│   ├── Agmarknet/
│   └── ENam/
│
├── Maps/
│   ├── Contracts/
│   └── OpenStreetMap/
│
├── Messaging/
│   ├── Sms/
│   └── WhatsApp/
│
└── Payments/
    └── Gateway/
```

External providers must never be treated as guaranteed services. Implement retries, timeouts, circuit breakers where justified, and fallback workflows.

---

# PART 3 — UI/UX REQUIREMENTS

# 20. Design System

## 20.1 Design Direction

KhetSetu should feel:

- Trustworthy.
- Agricultural.
- Modern.
- Accessible.
- Practical.
- Simple.

Avoid excessive gradients, decorative animations, and complicated dashboards.

## 20.2 Suggested Color Palette

| Purpose | Color |
|---|---|
| Primary | Deep agricultural green |
| Secondary | Natural leaf green |
| Accent | Warm harvest yellow |
| Background | Off-white |
| Text | Dark charcoal |
| Success | Green |
| Warning | Amber |
| Error | Red |

## 20.3 Typography

Use a clear typeface with appropriate Indian-language glyph coverage.

Suggested:
- Inter for Latin text.
- Noto Sans for multilingual coverage.

## 20.4 Farmer Navigation

Primary navigation:

1. Home.
2. My Crops.
3. Harvest.
4. Buyers.
5. Orders.
6. Profile.

The main dashboard should prioritize:

- Upcoming harvest.
- Available produce.
- Buyer opportunities.
- Orders awaiting action.
- Estimated selling returns.

## 20.5 Buyer Navigation

1. Overview.
2. Find Produce.
3. My Requirements.
4. Orders.
5. Shipments.
6. Business Profile.

## 20.6 Accessibility

- Minimum 44px touch targets.
- Clear labels.
- Limited text entry.
- Voice entry where available.
- Confirmation before important actions.
- Visible loading and offline states.
- No reliance on color alone to communicate status.

---

# PART 4 — TESTING AND QUALITY ASSURANCE

# 21. Testing Strategy

## 21.1 Unit Testing

Test:

- Net-return calculations.
- Matching scores.
- Quantity calculations.
- Reservation logic.
- Cost allocation.
- Order status transitions.

## 21.2 Integration Testing

Test:

- Authentication.
- Database transactions.
- API permissions.
- Notification queues.
- Market-price adapters.
- Order creation.
- Shipment creation.

## 21.3 End-to-End Testing

Important scenarios:

1. Farmer registers.
2. Farmer adds a farm.
3. Farmer creates a harvest forecast.
4. Buyer publishes demand.
5. Matching engine identifies the opportunity.
6. Farmer accepts.
7. Buyer confirms.
8. Order is created.
9. Shipment is arranged.
10. Delivery is completed.
11. Transaction is recorded.

## 21.4 Concurrency Testing

Specifically test:

- Two buyers attempting to reserve the same produce.
- Duplicate order requests.
- Concurrent order confirmation.
- Shipment quantity exceeding available quantity.
- Duplicate payment callbacks.

## 21.5 Mobile Testing

Test on:

- Low-end Android devices.
- Slow 3G-like connections.
- Unstable connections.
- Different screen sizes.
- Bengali and Hindi interfaces.

---

# PART 5 — DEPLOYMENT AND DEVOPS

# 22. Deployment Architecture

Initial production infrastructure:

```text
Internet
   |
   v
Nginx Reverse Proxy
   |
   +-------------------+
   |                   |
   v                   v
Next.js App        Laravel API
                       |
             +---------+---------+
             |         |         |
             v         v         v
         PostgreSQL   Redis    Storage
             |
             v
        Automated Backup

Redis
  |
  v
Laravel Queue Workers

Scheduler
  |
  v
Matching and Integration Jobs
```

## 22.1 Docker Services

```text
docker-compose.yml

services:
  nginx:
  frontend:
  backend:
  queue-worker:
  scheduler:
  postgres:
  redis:
```

## 22.2 Environments

- Local development.
- Testing.
- Staging.
- Production.

Each environment must use separate credentials and configuration.

## 22.3 CI/CD

Pipeline:

1. Code checkout.
2. Dependency installation.
3. Static analysis.
4. Linting.
5. Unit tests.
6. Integration tests.
7. Build frontend.
8. Build backend image.
9. Deploy to staging.
10. Smoke testing.
11. Production deployment after approval.

## 22.4 Backup Strategy

- Daily database backups.
- Retention policy.
- Encrypted off-server backup copies.
- Backup integrity verification.
- Documented restoration procedure.

## 22.5 Monitoring

Monitor:

- API latency.
- HTTP error rates.
- Queue backlog.
- Database performance.
- Disk utilization.
- Failed notifications.
- Integration failures.
- Authentication anomalies.

---

# PART 6 — PROJECT EXECUTION

# 23. Development Roadmap

## Phase 0: Research and Validation

**Duration:** 2 weeks.

Tasks:

- Interview farmers.
- Interview buyers.
- Contact FPOs.
- Select initial crop.
- Select pilot geography.
- Document existing selling practices.
- Validate pre-harvest coordination.

Deliverables:

- Research report.
- User personas.
- Validated requirements.
- Pilot partner shortlist.

## Phase 1: Foundation

**Duration:** 2 weeks.

Tasks:

- Repository setup.
- Frontend setup.
- Backend setup.
- PostgreSQL configuration.
- Authentication.
- Role-based authorization.
- Database migrations.
- CI/CD foundation.

Deliverable: Functional platform foundation.

## Phase 2: Core Supply and Demand

**Duration:** 3 weeks.

Tasks:

- Farmer profiles.
- Farm registration.
- Crop catalogue.
- Harvest forecasting.
- Produce listings.
- Buyer profiles.
- Buyer demand.
- Basic administrative tools.

Deliverable: Supply and demand management.

## Phase 3: Matching and Orders

**Duration:** 3 weeks.

Tasks:

- Matching engine.
- Quantity compatibility.
- Date compatibility.
- Geographic matching.
- Net-return calculator.
- Order management.
- Notification system.

Deliverable: End-to-end matching and transaction workflow.

## Phase 4: Logistics and Intelligence

**Duration:** 2 weeks.

Tasks:

- Shipment grouping.
- Transportation quotations.
- Market-price data adapter.
- Price history.
- Shipment tracking.
- Reporting.

Deliverable: Initial coordination intelligence.

## Phase 5: QA and Pilot Readiness

**Duration:** 2 weeks.

Tasks:

- Security testing.
- Performance testing.
- Mobile testing.
- Language testing.
- Operational testing.
- Deployment preparation.

Deliverable: Pilot-ready release.

## Phase 6: Field Pilot

**Duration:** 2–4 weeks.

Tasks:

- Farmer onboarding.
- Buyer onboarding.
- Live transaction monitoring.
- Shipment coordination.
- Farmer feedback.
- Buyer feedback.
- Performance measurement.

Deliverable: Pilot performance report.

---

# 24. Pilot Success Metrics

Initial pilot targets:

| Metric | Initial target |
|---|---:|
| Registered farmers | 50 |
| Active buyers | 10 |
| FPO partners | 1 |
| Successful completed orders | 20 |
| Farmer repeat usage | 30% |
| Order fulfillment rate | 80% |
| Verified transactions | 100% of completed orders |

These are proposed validation targets, not guaranteed outcomes.

## Primary Business Metric

**Farmer Net Realization Improvement**

Compare the farmer's net earnings per kilogram through KhetSetu against their comparable previous selling method.

Formula:

Improvement (%) =

((New Net Realization - Baseline Net Realization) / Baseline Net Realization) × 100

Use comparable produce quality, quantity, market conditions, and selling costs.

---

# PART 7 — BUSINESS MODEL

# 25. Monetization Strategy

KhetSetu should maintain free basic access for farmers.

Potential revenue streams:

## 25.1 FPO Subscription

Illustrative pricing:

- Starter: ₹999/month.
- Growth: ₹1,999/month.
- Enterprise: Custom pricing.

Features may include:

- Member management.
- Harvest aggregation.
- Procurement planning.
- Organization analytics.
- Shipment coordination.

## 25.2 Buyer Subscription

Illustrative pricing:

- Basic: ₹499/month.
- Professional: ₹999/month.
- Enterprise: Custom pricing.

## 25.3 Logistics Revenue

Potential revenue from:

- Shipment coordination.
- Transport-provider subscriptions.
- Business logistics integrations.

## 25.4 Enterprise Services

- Procurement integrations.
- Custom analytics.
- API access.
- Agricultural supply-chain software.

Pricing must be validated through customer interviews before commercial rollout.

---

# PART 8 — RISK MANAGEMENT

# 26. Product Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Farmers don't adopt technology | High | Assisted onboarding |
| Buyers don't provide future demand | High | Start with committed local buyers |
| Incorrect harvest forecasts | High | Forecast confidence and revision |
| Poor price data | High | Source and freshness indicators |
| Insufficient buyer demand | High | Focused geographic launch |
| Transport coordination failure | Medium | Manual operations initially |
| Fake users | High | Verification and monitoring |
| Payment disputes | High | Clear terms and transaction records |
| Poor connectivity | Medium | PWA and retry support |
| Seasonal changes | Medium | Multiple crop cycles in later phases |

# 27. Operational Risks

KhetSetu is not just a technology product.

It needs an operational process for:

- Farmer onboarding.
- Buyer verification.
- Crop information validation.
- Order coordination.
- Dispute resolution.
- Transport coordination.
- Transaction verification.

During the pilot, a human operations team should be able to intervene in matching and shipment coordination.

Automation should follow proven workflows, not precede them.

---

# PART 9 — FUTURE DEVELOPMENT

# 28. Version 2

Potential improvements:

- Voice-based agricultural data entry.
- Better regional-language support.
- Demand trend analysis.
- Automated market-price synchronization.
- Advanced route optimization.
- Buyer reliability scoring.
- FPO performance analytics.
- Crop-specific fulfillment recommendations.

# 29. Version 3

Long-term possibilities:

- AI-based demand forecasting.
- Historical crop-price prediction.
- Supply shortage detection.
- Procurement planning recommendations.
- Advanced agricultural analytics.
- Integration with additional agricultural platforms.
- National multi-region coordination.

Machine learning should be introduced only after sufficient verified historical data becomes available.

# 30. Long-Term Product Vision

KhetSetu should evolve into an agricultural coordination infrastructure layer.

The long-term ecosystem:

```text
Farmers
   |
   v
Harvest Planning
   |
   v
Supply Aggregation
   |
   v
Demand Matching
   |
   v
Procurement Coordination
   |
   v
Logistics Optimization
   |
   v
Buyers and Markets
   |
   v
Transaction Intelligence
```

The platform should connect the agricultural value chain without requiring farmers to replace the tools and institutions they already use.

---

# PART 10 — ENGINEERING ACCEPTANCE CRITERIA

# 31. MVP Release Checklist

## Authentication

- [ ] OTP registration works.
- [ ] OTP expiry is enforced.
- [ ] Role-based authorization works.
- [ ] Unauthorized access is rejected.
- [ ] Account suspension works.

## Farmer Management

- [ ] Farmer profile can be created.
- [ ] Farm location can be saved.
- [ ] Crop catalogue is available.
- [ ] Harvest forecast can be created.
- [ ] Forecast can be updated.
- [ ] Produce listing can be created.

## Buyer Management

- [ ] Buyer registration works.
- [ ] Buyer verification works.
- [ ] Demand can be published.
- [ ] Demand can be updated.
- [ ] Demand can be closed.

## Matching

- [ ] Crop compatibility works.
- [ ] Quantity compatibility works.
- [ ] Delivery-date compatibility works.
- [ ] Geographic distance is calculated.
- [ ] Ranking is reproducible.
- [ ] Provisional matches are distinguished from confirmed orders.

## Net Return

- [ ] Gross revenue is calculated.
- [ ] Transportation costs are included.
- [ ] Handling costs are included.
- [ ] Per-unit net return is calculated.
- [ ] Calculation assumptions are visible.

## Orders

- [ ] Order creation works.
- [ ] Quantity reservation is atomic.
- [ ] Duplicate requests are prevented.
- [ ] Order status transitions are validated.
- [ ] Delivery confirmation works.

## Logistics

- [ ] Compatible orders can be grouped.
- [ ] Vehicle capacity is checked.
- [ ] Cost allocation is visible.
- [ ] Shipment confirmation works.

## Administration

- [ ] User verification works.
- [ ] Buyer verification works.
- [ ] Suspicious listings can be reviewed.
- [ ] Orders can be monitored.
- [ ] Critical actions are audited.

## Infrastructure

- [ ] Production HTTPS works.
- [ ] Database backups work.
- [ ] Queue workers operate.
- [ ] Monitoring is configured.
- [ ] Restoration has been tested.

---

# PART 11 — ARCHITECTURAL DECISIONS

# 32. Architecture Decision Records

## ADR-001: Modular Monolith

**Decision:** Use a modular Laravel monolith.

**Reason:** Easier initial development, deployment, debugging, and transaction management.

**Future option:** Extract individual services when justified by scale or team ownership.

## ADR-002: PostgreSQL + PostGIS

**Decision:** Use PostgreSQL with PostGIS.

**Reason:** Geographic matching is a central product capability.

## ADR-003: PWA First

**Decision:** Start with a Progressive Web Application.

**Reason:** Lower installation barriers, easier distribution, and a shared frontend codebase.

## ADR-004: Rules-Based Matching First

**Decision:** Start with deterministic algorithms.

**Reason:** Transparent recommendations, easier debugging, and no requirement for a training dataset.

## ADR-005: Human-Confirmed Transactions

**Decision:** Matching recommendations do not automatically create confirmed purchases.

**Reason:** Agricultural supply, quality, prices, and delivery commitments require confirmation.

## ADR-006: Software-Only MVP

**Decision:** Do not require sensors, custom hardware, or physical infrastructure.

**Reason:** Lower initial cost and faster field validation.

## ADR-007: Human-Assisted Operations

**Decision:** Allow administrators and FPO operators to support matching and logistics manually.

**Reason:** Early transaction reliability is more important than premature automation.

---

# PART 12 — FINAL IMPLEMENTATION DIRECTIVE

# 33. What the Engineering Team Must Build First

The first implementation milestone should not be the entire platform.

Build the following complete workflow:

```text
Farmer Registration
       |
       v
Farm Registration
       |
       v
Harvest Forecast
       |
       v
Buyer Demand Creation
       |
       v
Supply-Demand Matching
       |
       v
Net Return Calculation
       |
       v
Farmer Accepts Opportunity
       |
       v
Buyer Confirms
       |
       v
Order Created
       |
       v
Delivery Completed
```

This is the minimum complete business workflow.

## Initial Repository Structure

```text
khetsetu/
│
├── apps/
│   ├── web/
│   │   ├── farmer/
│   │   ├── buyer/
│   │   └── admin/
│   │
│   └── api/
│       ├── app/
│       ├── bootstrap/
│       ├── database/
│       ├── routes/
│       └── tests/
│
├── packages/
│   ├── ui/
│   ├── types/
│   ├── validation/
│   └── api-client/
│
├── infrastructure/
│   ├── docker/
│   ├── nginx/
│   ├── database/
│   └── deployment/
│
├── docs/
│   ├── PRD.md
│   ├── TRD.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   ├── API.md
│   ├── SECURITY.md
│   ├── DEPLOYMENT.md
│   ├── TESTING.md
│   ├── ROADMAP.md
│   └── ADR/
│
├── scripts/
├── docker-compose.yml
└── README.md
```

The frontend can be organized as a shared Next.js application with role-based routes initially. Separate frontend applications should only be introduced if deployment or team ownership requires them.

## Engineering Rules

1. TypeScript strict mode must be enabled.
2. PHP code must follow consistent PSR standards.
3. Controllers must remain thin.
4. Business logic must belong to domain services or actions.
5. API validation must be explicit.
6. Database migrations must be version-controlled.
7. All critical operations must have automated tests.
8. No hardcoded market prices.
9. No fake buyer demand or fabricated agricultural data in production.
10. No automatic order confirmation without explicit authorization.
11. Every critical transaction must be auditable.
12. All external integrations must be isolated behind adapters.
13. All sensitive credentials must be stored outside source control.
14. All production changes must pass automated tests.

---

# FINAL PRODUCT DEFINITION

**KhetSetu is an India-focused agricultural supply-chain coordination platform that connects expected harvests with verified buyer demand, helps farmers evaluate net selling returns, and coordinates agricultural procurement and transportation.**

Its core innovation is moving agricultural coordination upstream: from finding a buyer after harvesting to identifying potential demand before harvesting.

Its success will be determined by actual completed transactions, improved farmer net realization, reliable procurement, and repeat usage.

**Build the coordination layer first. Validate it in one agricultural cluster. Expand only after real transactions prove its value.**

---

**Document end — KhetSetu PRD & TRD v1.0**