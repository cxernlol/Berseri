# Supabase Admin and Store Data Sync

## Goal

Make Supabase the source of truth for the product catalog, customer records, and orders so the storefront, customer dashboard, and admin dashboard show the same data. Keep payment processing manual until a payment provider is selected and integrated.

## Current behavior

- Product data is hard-coded in `data/products.ts` and read by the home page, catalog, and product detail routes.
- Checkout currently creates a random `KB-xxxxxx` reference in the browser and does not save an order.
- The direct WhatsApp checkout sends a message without creating an order.
- Checkout collects customer contact, address, delivery schedule, payment method, and notes.
- The admin dashboard has overview placeholders but no product, order, or customer records.
- Payment choices are displayed, but no payment provider or verified payment callback is configured.

## Proposed data model

Add one Supabase migration with these tables:

### `products`

Store the current `Product` fields: stable ID, slug, name, categories, price, optional original price, rating, review count, optional label, image URL, description, optional flower meaning, package contents, customization options, and review snapshots. Add an admin-managed non-negative `stock_quantity`, `stock_tracked`, `is_active`, `created_at`, and `updated_at`. Seed the existing static catalog so the storefront has products immediately after migration. Since actual inventory counts are not available, seeded products begin with stock tracking disabled; admins enter verified counts before enabling it.

### `customers`

Store the customer name, normalized phone, optional normalized email, optional link to `auth.users`, and timestamps. Checkout creates or updates the customer record. A signed-in buyer is linked to their Auth user; a guest is recorded by contact details. Admin customer pages show these records and their order counts.

### `orders`

Store a unique server-generated order reference (for example `KB-20261201-XXXXXXXX`), optional Auth user and customer links, order status, payment status, payment method, item subtotal, discount, final total, delivery address/city/postal code/date/time, notes, and timestamps. New orders start as `pending` and `unpaid`.

The order reference is an application order number. It is not a bank or payment-provider transaction ID. Payment status can be marked manually by an authorized admin.

### `order_items`

Store the product link when available plus an immutable snapshot of product name, slug, image, unit price, quantity, selected customizations, and line total. This preserves old orders if a product is edited or deactivated.

## Storefront and checkout behavior

- Read active products from Supabase for the home page, catalog, and product details. Preserve existing search, category, sorting, and cart behavior.
- Reflect product create/edit/deactivate and stock updates on the home page and catalog. Public product cards show availability or out-of-stock state only when tracking is enabled; exact stock counts remain admin-only.
- Create orders through a server-only path. The server validates contact and delivery fields, loads current product prices from Supabase, and calculates totals; client-provided prices and totals are never trusted.
- Orders start as `pending_confirmation` and do not reserve stock. When an admin confirms an order, the database checks requested quantities and deducts stock atomically. If stock is no longer sufficient, confirmation is rejected. Canceling a confirmed order restores its stock exactly once.
- Both standard checkout and direct WhatsApp checkout save the order first. WhatsApp opens with the saved order reference only after the database confirms the order was created. If persistence fails, show an error and do not clear the cart or open WhatsApp.
- Standard checkout continues to collect the full delivery details. Direct WhatsApp can keep its current minimum fields (name and phone); address and schedule remain optional until the customer confirms them in chat.
- If a signed-in Supabase user checks out, attach the order to that user. The customer dashboard reads only that user's own orders through row-level security.

## Admin behavior

- Keep the existing `/admin` authentication and `admin_users` allow-list.
- Add real order list/detail views with order reference, customer, line items, total, date, order status, payment method, and payment status. Admins can confirm/cancel orders and manually mark payment paid/unpaid. Confirmation enforces stock availability.
- Add product management backed by `products`: create products, edit product details and stock quantity, and deactivate products. Deactivation hides a product from the storefront without deleting historical order references. Product image URLs remain externally hosted as they are today; image upload is not part of this change.
- Add a customer list backed by `customers` with contact details and order counts. Customer records are read-only in this first version.
- Overview metrics come from database counts and totals. Empty/error states explain when records are unavailable.
- Keep service-role access server-only. Every admin read or write checks the signed-in user's confirmed email against `admin_users` before using the service-role client.

## Access control and data safety

- Public visitors can read active products only; product writes require an admin server action.
- Customers can read only their own orders and order items. Guest orders and customer records are not publicly readable.
- Checkout writes go through a server endpoint that validates input, derives prices from the database, and creates customer, order, and item snapshots atomically.
- Admin data access and mutations stay on the server and retain the current allow-list check.
- Do not expose or commit Supabase service-role credentials.

## Out of scope

- Payment gateway, bank verification, refunds, or automated payment webhooks.
- Stock/inventory tracking, shipping integrations, image uploads, customer editing, and customer accounts for guest buyers.
- Importing historical browser-generated order references; those orders were never stored.

## Acceptance criteria

1. Applying the migration seeds the existing catalog and creates the customer/order tables with access policies.
2. Storefront product pages reflect Supabase product and stock changes after refresh; sold-out products cannot be added to cart.
3. Both checkout paths create a durable order with a unique reference and immutable item prices before reporting success.
4. Failed order writes leave the cart intact and do not open the WhatsApp confirmation.
5. Admins can view/update orders, create/edit/deactivate products and adjust stock, and view customers; non-admins cannot access those records or mutations.
6. Confirming an order atomically checks and deducts stock; canceling a confirmed order restores stock once.
7. A signed-in customer sees only their own persisted order history.
8. Payment remains `unpaid` until an admin marks it paid; creating an order never implies that payment succeeded.
