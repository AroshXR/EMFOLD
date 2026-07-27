# EMFOLD API

Node/Express backend for EMFOLD auth, products, carts, orders, admin monitoring,
and dummy checkout. Data is stored in MongoDB.

## Architecture

The backend follows a lightweight MVC structure for the JSON API:

- `app.js` composes Express middleware, route mounts, and error handlers.
- `index.js` starts the server and optionally runs database setup.
- `routes/` defines endpoint paths and attaches route middleware.
- `controllers/` handles request validation, response payloads, and HTTP status codes.
- `models/` owns MongoDB queries, persistence helpers, and document mappers.
- `middleware/` contains cross-cutting Express middleware such as auth and roles.

Because this is a REST API, the view layer is represented by JSON response mapping rather
than server-rendered templates.

## Setup

From the repo root:

1. Copy `backend/.env.example` to `backend/.env`.
2. Set `MONGODB_URI` to your MongoDB Atlas connection string. Checkout uses
   MongoDB transactions, so the database must be Atlas, a replica set, or a
   sharded cluster rather than a standalone `mongod`.
3. Set a strong `JWT_SECRET`.
4. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` for the single admin login.
   The configured admin is created or updated by `npm run db:init`, and also
   self-heals on the first successful admin login.
5. Create indexes:

```bash
npm run db:init
```

6. Start the API:

```bash
npm run api:dev
```

The API runs on `http://localhost:3000` by default.

When working inside `backend/` directly, use `npm run db:init` and `npm run dev`.

## Main Routes

Auth:
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`

Products:
- `GET /api/products`
- `GET /api/products/:idOrSlug`

Customer:
- `GET /api/cart`
- `POST /api/cart/merge`
- `POST /api/cart/items`
- `PATCH /api/cart/items/:productId`
- `DELETE /api/cart/items/:productId`
- `DELETE /api/cart`
- `GET /api/orders`
- `GET /api/orders/:id`
- `POST /api/checkout/dummy-payment` (requires a stable `checkoutKey` and the
  displayed cart's `expectedCartFingerprint` in the JSON body)

Admin:
- `GET /api/admin/dashboard`
- `GET /api/admin/customers`
- `GET /api/admin/orders`
- `GET /api/admin/orders/:id`
- `PATCH /api/admin/orders/:id/status`
- `GET /api/admin/products`
- `POST /api/admin/products`
- `PATCH /api/admin/products/:id`
- `DELETE /api/admin/products/:id`

Use `Authorization: Bearer <token>` for protected routes.
