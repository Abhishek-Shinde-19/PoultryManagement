# Database design

All operational records use Mongoose timestamps. References are ObjectIds; farm-owned entities carry a farm scope/owner reference and are queried only after backend authorization.

| Collection | Main relationships and constraints |
| --- | --- |
| User | role, identity, auth hash; unique normalized email; farmer profile fields |
| Shed | farm owner; status, type, capacity; referenced by batches/devices |
| Batch | farm owner, shed; status and placement/completion data; index by owner/status/date |
| DailyRecord | batch, creator; unique `(batch, date)`; mortality and measurement validation |
| CompanySupply | batch and recorder; company source retained separately from farmer inventory |
| InventoryItem | owner, category, source, quantity and minimum stock |
| InventoryTransaction | item, user, optional batch; immutable ledger entry and stock update in one guarded operation |
| Notification | recipient and optional related entity; deduplication key for scheduled/threshold alerts |
| IoTDevice | shed, hashed device credential, heartbeat/status |
| SensorReading | device and shed, timestamp, measurement origin/simulation flag; time-series friendly index |
| FarmerPost | author, category, media metadata, moderation state; created-time index |
| Comment / Like / Follow / Report | references to users/posts; unique pairs prevent duplicate likes/follows/reports |
| KnowledgeArticle | author, category, draft/published state, publication date; text-search fields |
| Expense | owner, optional batch, category, amount and date |
| Enquiry | visitor contact, subject/message and pending/resolved state |

Implemented models use unique indexes for email, shed ID per owner, batch ID per owner, active batch per shed, daily record per batch/date, inventory SKU per owner, and community like/follow/report pairs. IoT credentials are hashed; inventory mutations append an `InventoryTransaction`. Community feed entries are paginated and admin removals are archived with a moderation state.

### Deletion policy

Use archival/status flags for users, sheds, batches, posts and articles where history matters. A shed with active batches, an inventory item with a nonzero balance, and entities referenced by financial/operational history cannot be hard-deleted. Transactions and readings are append-only; corrections use traceable entries or documented archival.
