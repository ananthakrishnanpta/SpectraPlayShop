# SpectraShop

A gaming gear counter: React floor on Vite, Spring Boot API, JWT sessions, role-based permissions, local product images, and Razorpay test checkout.

## Run it

You need JDK 25 and Node 22.

```bash
cd ecommerce
./mvnw spring-boot:run
```

```bash
cd frontend
npm install
npm run dev
```

The shop is at http://127.0.0.1:43123. The dev server proxies `/api` and `/uploads` to the API on port 8080.

The API stores data in an H2 file at `ecommerce/data` and images in `ecommerce/uploads/products`. To use MySQL instead:

```bash
./mvnw spring-boot:run -Dspring-boot.run.profiles=mysql
```

Create the `qshop_db` database first. Credentials come from `MYSQL_USER` and `MYSQL_PASSWORD` (defaults `root` / `12345`).

## Accounts

| Callsign | Email | Password | Clearance |
| --- | --- | --- | --- |
| nova | nova@spectrashop.dev | Player#12345 | Player |
| mica | mica@spectrashop.dev | Staff#12345 | Staff |
| quinn | quinn@spectrashop.dev | Admin#12345 | Admin |

Registration always creates a player. Admins change roles on the Clearance page.

## Permissions

| Permission | Player | Staff | Admin |
| --- | --- | --- | --- |
| product:read | yes | yes | yes |
| product:write | | | yes |
| product:delete | | | yes |
| order:read | own orders | all orders | all orders |
| order:manage | | yes | yes |
| payment:create | yes | yes | yes |
| player:read | yes | yes | yes |
| user:read | | yes | yes |
| user:manage | | | yes |

The catalog GET stays public. Writes on the original product controller are gated in `SecurityConfig` so that controller is unchanged. New endpoints also use `@PreAuthorize`. The JWT only carries the user id; every request reloads roles and permissions, so a clearance change applies on the next call.

## Razorpay test checkout

With `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` unset, checkout opens a local test sheet that follows the same order record:

- Success card `4111 1111 1111 1111`
- Decline card `4000 0000 0000 0002`
- Any future expiry and a 3-digit CVV

Set both variables to your Razorpay **test** keys and restart the API. The button then opens the official Razorpay modal, and the API checks the HMAC signature before marking the order paid. The secret never goes to the browser.

## Images

Admins upload JPG, PNG, or WebP (5 MB). Files land in `uploads/products` and are served from `/uploads/products/...`. Seed gear uses SVG covers written into that folder on first boot.
