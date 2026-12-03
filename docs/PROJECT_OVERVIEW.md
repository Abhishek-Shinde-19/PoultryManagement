# Shivratna Poultry Farm Management Portal

## Project summary

Shivratna Poultry is a web application for broiler contract farming. It gives a farm owner one place to track sheds, flocks, daily care, supplies, inventory, expenses, and sensor readings. The public website also introduces the farm, shares learning resources, and provides a farmer community.

In contract farming, the contracting company generally supplies chicks, feed, and agreed inputs. The farmer is responsible for day-to-day flock care and records. The app keeps company receipts separate from farmer-owned stock and operational expenses.

## Project goals

- Keep flock information and daily records organized by farm, shed, and batch.
- Help a farm owner follow bird counts, mortality, feed, water, weight, and shed conditions.
- Track company-provided supplies separately from items purchased and stocked by the farmer.
- Record operating expenses and make farm activity easier to review.
- Provide a path for sensor readings and alerts while clearly identifying simulated data.
- Give farmers a public place to learn and exchange practical experience.

## Users and access

| User type | What they can do |
| --- | --- |
| Visitor | Browse public pages, read published knowledge articles and community posts, and submit an enquiry. |
| Farmer | Sign in to community features such as a profile, posts, likes, comments, and follows. |
| Farm owner | Use the private farm workspace and manage records belonging to their own farm. |
| Super admin | Manage accounts and roles, moderate community content, and review enquiries and platform counts. |

Public registration creates a `farmer` account. A user cannot select an elevated role in the registration form. A super admin grants farm-owner access. Private farm APIs check the signed-in role and scope farm records to that owner.

## Main features

### Public website

- Landing page describing the contract-farming approach and daily farm work.
- Farm operations and facilities information.
- Farmer platform introduction, community, knowledge hub, and contact enquiry form.
- Business facts that have not been confirmed remain marked as placeholders.

### Farm owner workspace

- **Overview:** shed and batch counts, live birds, mortality, feed, low-stock items, expenses, charts, batch comparison, and recent notifications.
- **Sheds:** record shed name, identifier, type, capacity, and location.
- **Batches:** record flock placement, shed, contracting company, expected completion, and status.
- **Daily records:** enter feed, mortality, water, average bird weight, temperature, humidity, and notes by batch and date.
- **Company supplies:** record company receipts such as chicks or feed without automatically adding them to farmer-owned inventory.
- **Inventory:** manage farmer-owned items with stock transactions, minimum quantities, and expiry dates.
- **Expenses:** record farm operating costs by category, date, and optional batch.
- **Sensor monitoring:** register devices, review readings, and distinguish hardware readings from simulated readings.
- **Notifications and reports:** review alerts and create printable batch or date-range reports.

### Community and knowledge

- Community feed organized by poultry topic, with farmer profiles and posts.
- Likes, comments, follows, and reports, with moderation tools for admins.
- Published knowledge articles with search and category filtering.
- Image uploads can use Cloudinary when its optional credentials are configured.

## Typical farm workflow

1. A super admin gives the farm owner account the correct role.
2. The farm owner adds a shed and its capacity.
3. The owner creates a batch and records the birds placed.
4. The farmer records daily flock, feed, water, weight, and environment readings.
5. The owner records company receipts, farmer inventory transactions, and operating expenses in their separate sections.
6. The dashboard and reports summarize the saved records. Sensor values show whether they came from hardware or simulation.

## Technology and architecture

| Part | Technology | Responsibility |
| --- | --- | --- |
| Web client | React 18, Vite, React Router | Public pages, sign-in, community, and farm workspace UI. |
| Server | Node.js, Express | REST API, validation, authentication, authorization, reports, and scheduled work. |
| Database | MongoDB, Mongoose | User, farm, flock, financial, community, and sensor records. |
| Authentication | bcryptjs, JSON Web Tokens | Password hashing and signed API sessions. |
| Live updates | Socket.IO | Notify an open farm workspace when readings or notifications change. |
| Charts and icons | Recharts, Lucide React | Dashboard visualizations and interface icons. |
| Sensor example | ESP32 with SHT31 firmware | Example sensor client under `iot/esp32/`. |

The client calls the Express API under `/api`. The API authenticates users before private actions, validates input, and applies owner checks to farm data. MongoDB references connect records to their owner, shed, batch, device, or user. Device credentials are stored hashed. Inventory stock changes are recorded in a transaction ledger.

```mermaid
flowchart LR
  Browser[React and Vite website] -->|REST requests| API[Express API]
  Browser <-->|Live updates| Socket[Socket.IO]
  API --> Access[Authentication, role checks, validation]
  Access --> Models[Mongoose models]
  Models --> DB[(MongoDB)]
  Device[ESP32 and SHT31] -->|Device token and readings| API
  API -->|Notifications and reading updates| Socket
```

## Important data relationships

| Record | Relationship |
| --- | --- |
| User | Owns a farm or participates as a farmer, admin, or community member. |
| Shed | Belongs to a farm owner and can be referenced by batches and sensor devices. |
| Batch | Belongs to an owner and shed. Holds placement, status, and flock details. |
| DailyRecord | Belongs to a batch and records one day of flock care measurements. |
| CompanySupply | Records an item received from the contracting company for a batch. |
| InventoryItem | Represents farmer-owned stock; quantity changes are logged as inventory transactions. |
| Expense | Records an operating expense for an owner and optionally a batch. |
| IoTDevice / SensorReading | Connect a device and shed to timestamped hardware or simulated readings. |
| FarmerPost and related records | Store community content, comments, likes, follows, and reports. |
| KnowledgeArticle | Stores draft or published learning content. |
| Notification / Enquiry | Store a user alert or a visitor message. |

## Repository layout

```text
client/                    React and Vite website
  src/App.jsx              Public pages and route selection
  src/FarmWorkspace.jsx    Authenticated farm owner workspace
  src/AdminWorkspace.jsx   Admin tools
  src/PublicContentPages.jsx Community and knowledge pages
server/                    Express API and MongoDB models
  src/routes/              API endpoints by feature
  src/models/              Mongoose schemas and indexes
  src/middleware/          Authentication, roles, and error handling
  src/jobs/                Scheduled jobs
  src/scripts/              Admin bootstrap and sample data seeding
iot/esp32/                 ESP32 and SHT31 example firmware
docs/                      Setup, requirements, API, and project guides
docs/presentations/        Shared project presentation draft
```

## Run the project locally

### Requirements

- Node.js 20 or newer and npm.
- MongoDB locally or a MongoDB Atlas connection URI.

### Start the site and API

1. Copy `.env.example` to `.env`.
2. Set `MONGODB_URI` to your MongoDB connection string and set `JWT_SECRET` to a private random value of at least 32 characters.
3. From the repository root, install dependencies:

   ```powershell
   npm install
   ```

4. Start the API and website:

   ```powershell
   npm run dev
   ```

5. Open the website at `http://localhost:5173`. The API health endpoint is `http://localhost:5000/api/health`.

Useful commands:

```powershell
npm run build
npm run test --workspace server
```

The first command creates the production web build. The second runs the server's automated checks.

### Farm owner access

Signing up through the public form creates a farmer account, not a farm owner. A super admin must promote the account before it can open the private farm workspace. Admin bootstrapping instructions are in [SETUP_GUIDE.md](SETUP_GUIDE.md). No password for the development owner account is included in the repository.

## Development sample data

The demo seeder is `server/src/scripts/seedDemoFarm.js`. It adds clearly labeled example records for an active farm owner: one shed, one 1,000-bird batch, three daily records, a company feed receipt, an inventory item, an expense, a simulated reading, and a notification. It does not represent actual farm performance or connect to physical sensor hardware.

Run it with:

```powershell
npm run seed:demo --workspace server
```

The default target is `abhi@test.com`. To use another active farm-owner account, set `DEMO_FARM_OWNER_EMAIL` in the local environment before running the command. The script is safe to rerun for an account that already has its demo batch. MongoDB transactions must be supported by the selected MongoDB deployment.

The development database currently uses this sample set under the account above. Do not share the database password, JWT secret, or `.env` file. Use `.env.example` as the safe configuration template.

## Current limitations

- The flock, expense, inventory, and sensor examples are illustrative development records. Replace them with verified farm data before operational use.
- The current demo sensor reading is simulated. Physical ESP32 hardware must be configured before real readings are available.
- The sample expense has no currency configured.
- Business location, contact details, and other unconfirmed public facts remain placeholders.
- Cloudinary-backed image uploads require separate credentials.

## Suggested four-person contribution plan

This is a proposed split for planning the presentation. Update it to match the work each teammate actually completed.

| Team member | Main area | Detailed responsibilities |
| --- | --- | --- |
| **You: project lead and core integration** | Database, dashboard, and bringing the modules together | Coordinate requirements and integration; connect MongoDB and review the data model; connect the client to API responses; own the overall dashboard and analytics flow; verify owner-scoped records; prepare the end-to-end demonstration and explain how the modules fit together. |
| Teammate 2 | Flock operations | Shed and batch workflows; bird placement and status; daily records for feed, mortality, water, weight, and environment; validation and flock summaries. |
| Teammate 3 | Farm resources and costs | Company supply receipts; inventory item and stock transaction flows; medicine expiry and low-stock information; expense entry and cost summaries; relevant reports. |
| Teammate 4 | Accounts, community, and sensor support | Registration and login flows; roles and admin controls; community and knowledge pages; notifications; IoT device and simulated/hardware reading flow; supporting documentation. |

For the presentation, each teammate should explain their own module, show one related screen or workflow, and describe how its data connects to the rest of the application.
