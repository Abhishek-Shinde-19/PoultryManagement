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

For the farm workflow, sign in with an account that has the `farm_owner` role and open `/app`. Public registration creates a `farmer` account; a super admin must grant farm-owner access.

## Start locally

See [docs/SETUP_GUIDE.md](docs/SETUP_GUIDE.md). Copy `.env.example` to `.env`, configure MongoDB and a private JWT secret, run `npm install`, then `npm run dev`.

Run the database-independent API checks with `npm run test --workspace server`. Run the workspace loading and ledger export checks with `npm run test --workspace client`. Build the production frontend with `npm run build`.

## Structure

```text
client/   React + Vite public website, admin tools and farm owner workspace
server/   Express API, Mongoose models, access controls, reports and live updates
iot/      ESP32 + SHT31 example firmware
docs/     requirements, architecture, project overview and setup guides
```

For a walkthrough of the project, see the [farm portal demo presentation](docs/presentations/Shivratna_Farm_Portal_Demo_Draft.pptx).

## Development data

The farm owner workspace can be populated with clearly labeled synthetic records using `npm run seed:demo --workspace server`. These records are for development demonstrations only and do not represent actual farm performance. See [docs/PROJECT_OVERVIEW.md](docs/PROJECT_OVERVIEW.md) for project details and [docs/SETUP_GUIDE.md](docs/SETUP_GUIDE.md) for local setup. Never commit `.env` or real personal information.
