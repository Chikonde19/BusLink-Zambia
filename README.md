# BusLink Zambia

Nuxt 4 web application with a MongoDB-backed server API. Requires Node.js 20.19 or newer.

## Local setup

```sh
npm install
cp .env.example .env
```

Set `MONGODB_URI`, `MONGODB_USERNAME`, and `MONGODB_PASSWORD` to your Atlas values. The server supports Atlas URI username/password placeholders and URL-encodes credentials when it constructs the connection. Set `MONGODB_DATABASE` or it defaults to `buslink_zambia`. Use a MongoDB Atlas database user with least privilege and keep all `.env` files private.

Set a unique `SUPER_ADMIN_EMAIL` and a password of at least 10 characters in `.env`. On startup, the first API request creates that owner account, or promotes an existing account with that identifier to `super_admin` and resets its password from the configured value. Restart the app after changing these variables.

For an initial Bus Admin login from `.env`, set `BUS_ADMIN_EMAIL`, `BUS_ADMIN_PASSWORD`, and `BUS_ADMIN_COMPANY` to the exact company name. Additional Bus Admins should be created by the Super Admin from `/super-admin`, which links each login to the selected company. `BUS_ADMIN_*` credentials without a matching `BUS_ADMIN_COMPANY` are not assigned an admin role.

```sh
npm run dev
```

## Authentication

- Passengers register at `/register` with an email or phone and a password of at least 10 characters.
- The login form accepts the identifier and password. The server gets the account role from MongoDB; client submitted role values are ignored.
- Bus Admins cannot register themselves. The Super Admin provisions their company and login in `/super-admin`.
- The server hashes passwords using scrypt and stores only hashed session tokens. Sessions use an HTTP-only, same-site cookie and are revocable on logout.
- Company suspension prevents login, invalidates authenticated requests, and removes that operator's trips from passenger search.

## API routes

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`
- `GET /api/profile`, `PATCH /api/profile`, `POST /api/auth/password/change`
- `GET /api/trips?from=&to=&date=` lists available trips from active companies.
- `POST /api/admin/companies`, `GET /api/admin/companies`, `PATCH /api/admin/companies/:id`, and `POST /api/admin/companies/:id/admins` require a super admin.
- `GET /api/company/trips`, `POST /api/company/trips`, `PATCH /api/company/trips/:id` require the owning company admin.
- `GET /api/bookings` returns a passenger's own bookings, a company's bookings, or super-admin-safe booking counts.
- `POST /api/bookings` reserves seats for 10 minutes and requires an authenticated passenger.

All admin permissions are enforced in server handlers, not only by page navigation. Company admin queries are scoped to their company. Super-admin company summaries do not include passenger names.

## Current integration limits

The app can create accounts, manage companies and trips, search active trips, and reserve seats in MongoDB. Password changes are available after login. Password reset and account verification need an email/SMS delivery provider, which is not configured; the login page links to email support for reset requests. No mobile money/card payment provider is configured. A booking remains `pending` until a payment integration confirms it; a reservation is not a paid ticket. Configure MongoDB backups and HTTPS before production deployment.

## Build

```sh
npm run build
npm run preview
```
