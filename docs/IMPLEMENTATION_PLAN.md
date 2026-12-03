# Implementation plan

## Architecture

- `client/`: React 18, Vite, JavaScript, React Router, Tailwind-compatible design tokens, Axios, Recharts and Lucide.
- `server/`: Express REST API, Mongoose models, JWT-based identity, role/ownership middleware, Socket.IO, scheduled jobs and validation.
- MongoDB stores user, farm operations, supply, inventory, notification, IoT, community, knowledge, expense and enquiry records in separate collections.
- A farm owner’s records are scoped by authorized farm membership in backend query helpers. Community profile data is separate from private farm records.
- IoT devices authenticate with per-device credentials, separate from user JWTs. Readings are monitoring-only; no equipment control is included.

## Business rules

- Company supplies and farmer-owned inventory are separate records and sources.
- Current live birds equal placement quantity minus cumulative batch mortality. Mortality cannot exceed placement quantity; daily batch/date records are unique.
- Shed capacity and active-batch occupancy are checked when batches are placed.
- Inventory quantity changes happen only through a transaction and a concurrency-safe update; negative stock is rejected except through an authorized adjustment policy.
- FCR is shown only when feed and corresponding reliable weight data are both available.
- Environmental alert thresholds are configurable by shed/bird age guidance; no universal safe range is assumed.
- Platform dashboards are derived from stored records. Empty data is represented as an empty state, never invented numbers.

## Phases

1. **Implemented:** project foundation, responsive public pages, MongoDB API connection setup, enquiry capture.
2. **Implemented:** hashed-password farmer accounts, JWT sessions, role and ownership checks, owner/admin dashboards.
3. **Implemented:** shed, batch and daily-record APIs and owner forms; unique day entries and mortality guard.
4. **Implemented:** company supply ledger, inventory transaction ledger, low-stock alerts and notification center.
5. **Implemented:** device-token ingestion, age-based thresholds, simulated readings, Socket.IO events, scheduled checks and ESP32/SHT31 example.
6. **Implemented:** farmer profiles, feed, uploads (Cloudinary configuration required), likes, comments, follows and moderation.
7. **Implemented:** knowledge hub, admin publishing, expenses, analytics and PDF reports.
8. **Verified where possible:** production frontend build, server module syntax, API validation/access tests and local frontend route responses. Database-backed integration and hardware tests need a MongoDB connection and an ESP32/SHT31 device, neither is configured in this workspace.

At each phase, document what is implemented and what remains. Keep Mongo-backed behavior covered by integration tests once a database URI is available; database-independent API checks run with `npm run test --workspace server`.
