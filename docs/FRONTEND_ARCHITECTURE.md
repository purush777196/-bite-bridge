# BiteBridge Frontend Architecture & Order Lifecycle

## State Topology
- `useAuthStore` (`frontend/src/stores/authStore.ts`): Holds the active demo `User`, session token, `rememberMe`, and `theme` (`light` | `dark`), persisted to `localStorage` (`bitebridge_user`).
- `usePlatformStore` (`frontend/src/stores/platformStore.ts`): Holds all shared entities (`restaurants`, `foodItems`, `orders`, `kitchenOrders`, `deliveries`, `deliveryPartners`, `deliveryZones`, `inventory`, `kitchenStaff`, `coupons`, `campaigns`, `banners`, `supportTickets`, `faqs`, `notifications`, `transactions`, `settlements`, `payouts`, `refunds`, `invoices`, `auditLogs`, `settings`, `cart`), persisted to `localStorage` (`bitebridge_platform_state_v1`).

## Validated Order State Machine
Valid transitions are enforced via `VALID_ORDER_TRANSITIONS` in `platformStore.ts`:
`pending → confirmed → preparing → ready → picked_up → out_for_delivery → delivered → refunded` (with `cancelled` permitted before pickup).
