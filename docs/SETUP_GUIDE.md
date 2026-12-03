# Local setup

## Requirements

- Node.js 20 or newer and npm.
- MongoDB locally, or a MongoDB Atlas connection URI.

## Run

1. Copy `.env.example` to `.env` and set `MONGODB_URI` and a long random `JWT_SECRET`.
2. Run `npm install` at the repository root.
3. Run `npm run dev` to start the API (`http://localhost:5000`) and site (`http://localhost:5173`).
4. Check `http://localhost:5000/api/health` for API/database status.
5. Run `npm run test --workspace server` for the API validation and authorization checks; run `npm run build` to create the frontend production build.

No default/demo account exists. Public registration creates a farmer/community account only; elevated accounts are not self-assigned. Never use a development secret in production. Cloudinary credentials are optional until community image uploads are implemented. Business contact details are intentionally placeholders until provided.

To provision the first administrator, set `BOOTSTRAP_ADMIN_NAME`, `BOOTSTRAP_ADMIN_EMAIL`, and a one-time `BOOTSTRAP_ADMIN_PASSWORD` of at least 16 characters in your local environment, then run `npm run bootstrap:admin --workspace server`. The script refuses if a super admin already exists. Remove those temporary variables after it succeeds. The admin can promote farmer accounts to farm owner through the protected account management API.

The ESP32 sample uses HTTPS with a server certificate authority. Configure a device in the owner API, copy the device token into the firmware locally, and paste the trusted root CA certificate. Do not commit Wi-Fi credentials or device tokens. Simulated readings use the authenticated `/api/iot/simulated-readings` endpoint and are explicitly flagged.

## Current scope

The public landing page, enquiry API, farmer registration, sign-in, and role guard are in place. Farm dashboards and private operational modules are still being implemented.
