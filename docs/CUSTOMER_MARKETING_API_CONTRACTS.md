# BiteBridge Member 01 — Customer & Marketing API Contracts

All customer/marketing endpoints require `x-user-id` (except public catalog/active-list GETs) and enforce ownership or role checks.

| Endpoint | Methods | Auth / Guard | Description |
|---|---|---|---|
| `/api/customer/profile` | `GET`, `PATCH` | `x-user-id` ownership (`401`/`403`) | Fetch or update customer name, 10-digit phone, preferences |
| `/api/customer/addresses` | `GET`, `POST` | `x-user-id` ownership (`401`/`403`) | List or create delivery address (6-digit pincode) |
| `/api/customer/addresses/[id]` | `PATCH`, `DELETE` | `x-user-id` ownership (`403`/`404`) | Update or delete owned delivery address |
| `/api/customer/catalog` | `GET` | Public | Filter restaurants & dishes (`q`, `cuisine`, `maxPrice`, `minRating`, `vegOnly`, `restaurantId`) |
| `/api/customer/cart` | `GET`, `POST`, `PATCH`, `DELETE` | `x-user-id` (`401`) | Persistent cart with authoritative menu/addon pricing & single-restaurant rule (`409`) |
| `/api/customer/checkout` | `POST` | `x-user-id` + `Idempotency-Key` | Atomic order creation, replay returns `200` (`idempotentReplay: true`) |
| `/api/customer/orders` | `GET` | `x-user-id` (`401`) | List customer orders (`?status=active\|past`) |
| `/api/customer/orders/[id]` | `GET` | `x-user-id` ownership (`403`) | Order details, status history, OTP |
| `/api/customer/orders/[id]/reorder` | `POST` | `x-user-id` ownership (`403`) | Validates live menu availability for reorder |
| `/api/customer/favourites` | `GET`, `POST`, `DELETE` | `x-user-id` (`401`) | Persist favourite restaurants/dishes with unique constraint (`409`) |
| `/api/customer/reviews` | `GET`, `POST` | `x-user-id` (`401`/`403`) | Verified `delivered`-only reviews (`409`), 1–5 rating, duplicate guard |
| `/api/coupons/validate` | `GET`, `POST` | `x-user-id` on `POST` | Active coupons; validates expiry, `minimumOrder`, global/user limits (`409`) |
| `/api/marketing/campaigns` | `GET`, `POST`, `PATCH` | `marketing` / `admin` role (`403`) | Campaign CRUD & date-range scheduling |
| `/api/marketing/banners` | `GET`, `POST`, `PATCH` | `marketing` / `admin` role (`403`) | Banner creation, toggle & expiry scheduling |
| `/api/customer/loyalty` | `GET`, `POST` | `x-user-id` (`401`) | Reward ledger, redemptions, referral bonuses with duplicate guard (`409`) |
| `/api/customer/notifications` | `GET`, `POST`, `PATCH` | `x-user-id` (`401`) | Order/promo notifications enforcing `orderUpdates` & `promotions` opt-ins |
| `/api/ai/meal-concierge` | `POST` | Server `GEMINI_API_KEY` (demo fallback) | Gemini `gemini-3.5-flash-lite` structured meal recommendations |
| `/api/ai/marketing-copy` | `POST` | Server `GEMINI_API_KEY` (demo fallback) | Gemini `gemini-3.5-flash-lite` campaign & coupon copy generator |
