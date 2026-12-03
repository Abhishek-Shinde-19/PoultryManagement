# API documentation (foundation)

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Access | Behavior |
| --- | --- | --- | --- |
| GET | `/health` | Public | API and MongoDB connection status |
| POST | `/auth/register` | Public, rate-limited | Creates a farmer account (10+ character password) |
| POST | `/auth/login` | Public, rate-limited | Returns a short-lived JWT and public profile |
| GET | `/auth/me` | Bearer JWT | Returns the current active user's public profile |
| POST | `/enquiries` | Public, rate-limited | Validate and persist a visitor enquiry |
| GET/POST | `/sheds` | Farm owner | List or create owned sheds |
| GET/PATCH/DELETE | `/sheds/:id` | Farm owner | Read/update an owned shed; delete only before batch history exists |
| GET/POST | `/batches` | Farm owner | Paginated/filterable batches; create a batch in an owned shed |
| GET/PATCH | `/batches/:id` | Farm owner | Read/update owned batch state |
| GET/POST/PATCH/DELETE | `/daily-records` | Farm owner | Filtered daily records, unique batch/day entry and mortality-safe changes |
| GET/POST/PATCH | `/company-supplies` | Farm owner | Keep contracting-company supply receipts separate from farmer stock |
| GET/POST/PATCH/DELETE | `/inventory` | Farm owner | Manage items without direct quantity edits |
| GET | `/inventory/transactions` | Farm owner | Read the farm-wide stock ledger |
| POST/GET | `/inventory/:id/transactions` | Farm owner | Append a stock transaction and read its ledger |
| GET/PATCH | `/notifications` | Signed-in user | List, filter, and mark owned notifications read |
| PATCH | `/notifications/read-all` | Signed-in user | Mark all own notifications read |
| POST/GET | `/iot/devices` | Farm owner | Register devices (credentials returned once) and list owned devices |
| PATCH | `/iot/devices/:id` | Farm owner | Update device settings or disable it |
| POST | `/iot/devices/:id/readings` | Device token | Accept authenticated ESP32 hardware readings |
| POST | `/iot/simulated-readings` | Farm owner | Accept an explicitly marked development reading |
| GET | `/iot/readings` | Farm owner | Paginated historical readings and latest reading |
| GET/POST | `/community/posts` | Public/read, farmer/write | Paginated public feed and create post |
| PATCH/DELETE | `/community/posts/:id` | Author or admin | Edit own post or remove it |
| PUT/DELETE | `/community/posts/:id/like` | Signed-in user | Like/unlike with duplicate prevention |
| GET/POST | `/community/posts/:id/comments` | Public/read, signed-in/write | Read or add comments |
| POST | `/community/posts/:id/reports` | Signed-in user | Report once per user/post |
| POST | `/community/uploads` | Signed-in user | Image upload to Cloudinary, if configured |
| PATCH | `/community/profile` | Signed-in user | Edit own farmer profile |
| PUT/DELETE | `/community/farmers/:id/follow` | Signed-in user | Follow or unfollow another farmer |
| GET | `/knowledge` and `/knowledge/:slug` | Public | Published article search and details |
| POST/PATCH/DELETE | `/knowledge/admin` | Super admin | Manage and publish articles |
| GET/POST/PATCH/DELETE | `/expenses` | Farm owner | Operational expenses, independent of contract settlements |
| GET | `/expenses/summary/monthly` | Farm owner | Monthly operational expense totals for a year |
| GET | `/analytics/dashboard` | Farm owner | Aggregates based on database records |
| GET | `/reports/batches/:id.pdf` | Farm owner | Printable batch report |
| GET | `/reports/summary.pdf` | Farm owner | Printable date range activity report |
| GET/PATCH/DELETE | `/admin/enquiries` | Super admin | Review and resolve enquiries |
| GET | `/admin/stats` | Super admin | Platform-level counts without exposing farm records |
| GET/PATCH | `/community/admin/users` | Super admin | Manage accounts and roles |
| GET/PATCH | `/community/admin/reports` | Super admin | Review content reports |

The ESP32 authenticates with `X-Device-Token`, which is stored hashed and never sent to the browser. Hardware readings are marked `source: hardware`; development readings are marked `source: simulated` and `simulated: true`. A device must be configured with age-based temperature and humidity ranges from farm guidance before it can generate environmental alerts. No automatic equipment controls are available.

Enquiry body: `{ "name": "...", "mobile": "...", "email": "...", "subject": "...", "message": "..." }`. Name, subject, message (at least 10 characters), and email or mobile are required. At most five submissions per client IP in 15 minutes. Successful response is HTTP 201 with the new record ID. Private admin enquiry routes are planned with the admin authorization phase.

Errors use `{ "error": { "code": "...", "message": "..." } }`.

Registration body: `{ "name": "...", "email": "...", "password": "..." }`. Public registration always creates the `farmer` role; clients cannot choose an elevated role. The JWT signing key must be set to at least 32 characters. Further account administration and farm-owner provisioning will be added with the admin controls.

## Stock ledger

Open **Stock ledger** in the farm owner sidebar to review movements across inventory items. Archived items retain their transaction history. Apply a movement type or date range, then select **Export page CSV** to download the rows on the displayed page.

`GET /api/inventory/transactions` accepts these optional query parameters.

| Parameter | Accepted values |
| --- | --- |
| `from`, `to` | Inclusive UTC dates in `YYYY-MM-DD` format. Either bound can be supplied alone. |
| `type` | `STOCK_IN`, `STOCK_OUT`, or `ADJUSTMENT` |
| `page` | Positive integer, default 1 |

The response contains `data` and `pagination` with `page`, `limit` (25), and `hasNext`. Rows are ordered by transaction date descending, then by document ID descending for matching timestamps. Each movement includes the signed quantity change and the balance stored when the transaction was recorded. Item names and units come from the current item record.
