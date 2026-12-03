# Shivratna Poultry platform — initial requirements

## Purpose

Support the work of a broiler contract farm and provide a farmer learning/community space. This is not a consumer poultry store. The company generally supplies day-old chicks, feed and agreed supplies; the farmer manages the flock and its daily care; the company purchases grown birds under the contract terms.

## Roles

- **Super Admin:** users, community moderation, knowledge articles, platform statistics and enquiries.
- **Farm Owner:** farm, shed, batch, daily record, supply, farmer-owned inventory, expenses, monitoring and reports.
- **Farmer/Community Member:** their public profile, posts, comments, likes, follows, reports and published learning content.

Private farm records must never be visible to community members. Backend authorization is authoritative.

## Requirements

The system will maintain separate timestamped collections for users, sheds, batches, daily records, company supplies, inventory items and transactions, notifications, IoT devices/readings, farmer posts, comments, likes, follows, reports, knowledge articles, expenses and enquiries. Related documents use references and indexed fields. Large public feeds are paginated.

Environmental measurements must identify manual versus sensor origin. Simulated IoT data is visibly marked. Thresholds are configurable. Monitoring only; no poultry equipment actuation.

Personal data, credentials and connection secrets must not be committed. Demo identities and records, if later provided, must be explicitly identified as DEMO DATA.

## Known placeholders

Business location, phone, email, social accounts, company/contract-specific terms, farm counts, capacity, certifications and real performance metrics have not been supplied. Public copy must not invent them.
