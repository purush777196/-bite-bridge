# BiteBridge – Smart Food Ordering and Delivery Platform (Frontend)

> **Tagline:** Bridging the Gap Between Kitchens and Customers.

BiteBridge is a modern, responsive Next.js App Router frontend application implementing **16 public pages**, **demo role-based authentication**, and **10 interconnected operational dashboards** sharing a unified Zustand + LocalStorage mock state with Indian Rupee (`₹` / INR) currency formatting.

---

## Technology Stack

- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript
- **Styling & UI:** Tailwind CSS v4, Framer Motion, Lucide React, Poppins & Inter fonts
- **Charts & Visualization:** Recharts
- **State & Persistence:** Zustand (`persist` middleware with LocalStorage)
- **Forms & Validation:** React Hook Form + Zod
- **Notifications:** Sonner toasts

---

## All 10 Role-Based Dashboards

| # | Dashboard | Route | Demo Email | Core Capabilities |
|---|---|---|---|---|
| 1 | **Customer** | `/customer` | `customer@bitebridge.com` | Discover restaurants, customize dishes, cart, coupons (`BITE100`, `FEAST20`, `FREEDEL`), simulated UPI/Card/Wallet/COD checkout, live order timeline & OTP, order history, reorder, favorites, addresses, loyalty rewards, reviews |
| 2 | **Restaurant Owner** | `/restaurant` | `restaurant@bitebridge.com` | Revenue/order analytics, accept/reject incoming orders, menu & category CRUD, availability toggles, inventory stock management, kitchen staff, operating hours, offers, reviews, CSV export |
| 3 | **Kitchen Staff** | `/kitchen` | `kitchen@bitebridge.com` | Kanban Kitchen Display Board (`Pending → Preparing → Ready → Completed`), live prep timers, priority badges, cooking instructions, delayed alerts, ingredient flags |
| 4 | **Delivery Partner** | `/delivery-partner` | `delivery@bitebridge.com` | Online/offline toggle, accept/reject assignments, simulated GPS navigation map, pickup & out-for-delivery updates, 4-digit OTP verification, earnings, payouts, issue reporting |
| 5 | **Delivery Manager** | `/delivery-manager` | `dispatch@bitebridge.com` | Live fleet tracking radar, manual partner assignment/reassignment, delivery zone & surge controls, issue resolution, route optimizer, CSV delivery reports |
| 6 | **Super Admin** | `/admin` | `admin@bitebridge.com` | Platform KPIs, customer suspension/activation, restaurant & rider KYC approvals, commission controls, staff/role matrix, order/txn monitor, audit logs, system settings |
| 7 | **Finance Manager** | `/finance` | `finance@bitebridge.com` | INR revenue analytics, transaction status filters, restaurant settlements, rider payouts, refund approvals, GST invoices, reconciliation, CSV ledger export |
| 8 | **Customer Support** | `/support` | `support@bitebridge.com` | Ticket triage, priority & assignment controls, simulated live customer chat, FAQ management, support performance metrics |
| 9 | **Marketing Manager** | `/marketing` | `marketing@bitebridge.com` | Campaign launcher, coupon & discount management, promotional banners, featured restaurants, referrals & loyalty catalog, customer segments, push broadcasts |
| 10 | **Analytics & AI** | `/analytics` | `analytics@bitebridge.com` | Order/revenue/cuisine analytics, peak hours, simulated demand & revenue forecasts, persona-based dish recommender, churn & sentiment analysis, CSV export |

> **Demo Password:** `demo123` (or click any **1-Click Role Card** on `/login`).

---

## Public Website Routes

- `/` – Landing page (Hero, search, categories, featured kitchens, trending food, offers, how it works, testimonials, partner CTAs, newsletter)
- `/explore/restaurants` – Search & filter restaurants
- `/explore/food` – Search & filter dishes with customization modal
- `/restaurant/[id]` – Public restaurant menu & reviews
- `/about`, `/contact`, `/partner/restaurant`, `/partner/delivery`
- `/login`, `/register`, `/forgot-password`, `/reset-password`
- `/privacy`, `/terms`, `/unauthorized`, `/404`

---

## Installation & Startup Commands

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`.

Quality checks:

```bash
npm run lint
npx tsc --noEmit
npm run build
```

---

## Folder Structure

```text
frontend/
├── public/
└── src/
    ├── app/                  # App Router pages (public, auth, 10 dashboards)
    ├── components/
    │   ├── charts/           # Recharts wrappers (Area, Bar, Pie, MultiLine)
    │   ├── layout/           # PublicNavbar, PublicFooter, DashboardLayout + RoleGuard
    │   ├── providers/        # AppProviders (theme sync + Sonner Toaster)
    │   └── ui/               # BrandLogo, SafeImage, DataTable, Modal, OrderTimeline, etc.
    ├── constants/            # Brand colors, routes, role labels, storage keys
    ├── features/             # Modular dashboard feature views (10 dashboards)
    ├── mocks/                # Realistic Indian INR datasets (users, catalog, ops, engagement)
    ├── services/             # Backend-ready async service abstraction (mockService.ts)
    ├── stores/               # Zustand stores (authStore.ts, platformStore.ts)
    ├── types/                # Shared TypeScript interfaces
    └── utils/                # INR formatting, dates, validation, CSV export
```

---

## Mock Data Architecture & End-to-End Lifecycle

All 10 dashboards read and mutate the same Zustand `usePlatformStore` persisted under `localStorage` (`bitebridge_platform_state_v1`), enabling a continuous cross-dashboard order lifecycle:

1. **Customer** (`/customer`) adds customized items, applies coupon, and places an order (`pending`).
2. **Restaurant Owner** (`/restaurant`) accepts the order (`confirmed`), generating a **KitchenOrder** ticket.
3. **Kitchen Staff** (`/kitchen`) moves the ticket from `pending → preparing → ready`, automatically creating a **Delivery** assignment.
4. **Delivery Manager** (`/delivery-manager`) assigns or reassigns a **Delivery Partner**.
5. **Delivery Partner** (`/delivery-partner`) accepts, confirms pickup (`picked_up`), marks `out_for_delivery`, and enters the customer's 4-digit **OTP** to mark `delivered`.
6. **Finance** (`/finance`) and **Analytics** (`/analytics`) reflect the completed INR transaction, commission, and metrics immediately.

---

## Future Backend Integration Plan

1. Replace `src/services/mockService.ts` and Zustand store mutations with REST API calls pointing to `API_ENDPOINTS` in `src/constants/index.ts`.
2. Swap demo LocalStorage authentication in `authStore.ts` with HTTP-only JWT cookies or OAuth2/NextAuth sessions enforced on the server.
3. Connect WebSockets / SSE for live kitchen KDS updates and real-time GPS rider coordinates.
4. Connect Razorpay / Cashfree / Stripe India for live UPI, card, and payout disbursements.

---

## Known Limitations

- **Frontend-only prototype:** No live backend database, payment gateway, or real SMS/OTP provider is connected.
- **Demo Authentication:** Authentication and role guards run client-side via LocalStorage (`non-production`).
- **Simulated Maps & AI:** Live tracking maps are SVG radar visualizations and Analytics AI forecasts/recommendations use deterministic simulated datasets rather than trained ML models.
