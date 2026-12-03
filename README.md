# Shivratna Poultry — Smart Farm Management & Farmer Community

A MERN application for a broiler contract farming operation. The farm workflow reflects the business relationship: the contracting company generally supplies chicks, feed and agreed inputs, while the farmer manages daily flock care and the company purchases grown birds under the contract.

## Current implementation

- Responsive public landing page with contract farming explanation, farm operations, open/EC shed overview, platform introduction, and clear placeholders for unconfirmed business details.
- Express/Mongoose API foundation with MongoDB startup checks, security headers, configured CORS, safe JSON errors, health route and rate-limited persistent public enquiries.
- Password-hashed farmer registration, JWT sign-in, current-account endpoint, and backend role guard. Public users cannot assign themselves an elevated role.
- Owner-scoped farm APIs for sheds, batches, daily records, company supply receipts, farmer-owned inventory transactions and notifications.
- IoT device registration, separate device-token authentication, hardware/simulated reading ingestion, Socket.IO updates, age-based configured alerts, and sample ESP32/SHT31 firmware.
- Farmer profile/community feed, image upload integration, likes, comments, follows, reports and moderation; knowledge article management; operational expenses; analytics and printable PDF reports; enquiry moderation.
- Architecture, requirements, data relationships and local setup documented in `docs/`.

Private application modules are delivered incrementally; do not interpret the public site as evidence that authentication or farm modules are already available.

## Start locally

See [docs/SETUP_GUIDE.md](docs/SETUP_GUIDE.md). Copy `.env.example` to `.env`, configure MongoDB and a private JWT secret, run `npm install`, then `npm run dev`.

Run the database-independent API checks with `npm run test --workspace server`. Build the production frontend with `npm run build`.

## Structure

```text
client/   React + Vite public experience and future dashboard
server/   Express API, Mongoose persistence and future real-time services
iot/      ESP32 firmware (planned)
docs/     requirements, architecture, data and setup guides
```

## Business data

No capacity, location, certifications, contact details, performance metrics or demo accounts have been invented. The dashboard mock illustration is explicitly labeled as illustrative and contains no farm data. Never commit `.env` or real personal information.
