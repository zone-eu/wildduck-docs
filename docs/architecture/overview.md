---
sidebar_position: 1
title: Architecture Overview
---

# Zone Mail Suite Architecture

![Zone Mail Suite Architecture](/img/sprites/presenting_server.png)


WildDuck is part of the Zone Mail Suite — a collection of components that together form a complete, scalable email server. Each component handles a specific role and can be independently scaled.

## Components

| Component | Role | Default Port |
|-----------|------|-------------|
| **WildDuck** | IMAP/POP3 server + HTTP API | IMAP: 9993, POP3: 9995, API: 8080 |
| **WildDuck MCP** (optional) | Read-only mail access for MCP clients | 8082 |
| **WildDuck metrics** (optional) | Prometheus monitoring | 8081 |
| **Kirin** + kirin-plugin-wildduck | Inbound SMTP (receiving mail) | Public MX: 25 |
| **ZoneMTA** + zonemta-wildduck | Outbound SMTP (sending mail) | 587 |
| **Rspamd** | Spam filtering | 11333 |
| **MongoDB** | Persistent storage | 27017 |
| **Redis** | Pub/sub, caching, rate limiting | 6379 |

## Inbound Mail Flow

The [inbound SMTP server](/docs/architecture/inbound-smtp) receives mail for your domains. Kirin is the recommended receiver for new deployments. Existing deployments can also use Haraka.

```
Internet
  ↓
MX record → Kirin (port 25)
  ↓
Recipient validation and rate limits
  ↓
Rspamd spam check (when enabled)
  ↓
kirin-plugin-wildduck delivers accepted messages
  ├── Processes SPF, DKIM, DMARC, ARC, and BIMI
  ├── Applies message filters (forward, autoreply, etc.)
  └── Stores message in MongoDB, attachment payloads in GridFS or S3
  ↓
Redis pub/sub notification
  ↓
Connected IMAP clients receive update
```

## Outbound Mail Flow

When a user sends an email:

```
Email client (SMTP submission)
  ↓
ZoneMTA (port 587)
  ↓
zonemta-wildduck plugin
  ├── Authenticates user against WildDuck
  ├── Validates From: address matches user
  ├── Applies rate limits
  ├── Signs with DKIM
  └── Copies to Sent Mail folder
  ↓
ZoneMTA queue → Internet
```

Messages can also be submitted via the WildDuck HTTP API (`POST /users/:user/submit`), which queues them through ZoneMTA.

## No Single Point of Failure

The mail suite can be deployed without a single point of failure by replicating its application services and storage:

- **WildDuck**: Run multiple instances behind a TCP load balancer (e.g., HAProxy). Users can connect to any instance.
- **Kirin** scales horizontally as a single process per container. Run multiple replicas behind a TCP load balancer or publish multiple MX hosts.
- **ZoneMTA**: Run multiple submission servers behind a load balancer.
- **MongoDB**: Use replica sets for high availability, sharding for horizontal scaling.
- **Redis**: Use Redis Sentinel for automatic failover.

## Storage Architecture

MongoDB stores the persistent account and message model:

- **Messages**: Parsed into MIME tree structure, stored in the `messages` collection
- **Attachments**: Deduplicated by content hash, with a MongoDB catalog and payloads in GridFS or optional [S3 storage](/docs/operations/attachment-storage)
- **User data**: Accounts, addresses, mailboxes, filters, settings in the main `wildduck` database

The GridFS database can be configured separately through `dbs.gridfs`, allowing message metadata and attachment payloads to use different storage resources. S3 and GridFS payloads can coexist. Draft uploads and audit copies continue to use GridFS.

## Redis Usage

Redis serves several purposes in the mail suite:

- **Pub/sub**: Propagates mailbox change notifications to connected IMAP clients
- **Caching**: User profile cache, mailbox counters
- **Rate limiting**: Authentication attempts, outbound recipient limits, forwarding limits
- **2FA**: Stores temporary WebAuthn challenges and used TOTP tokens
- **Job queues**: BullMQ-based queues for webhook delivery and [full-text search](/docs/concepts/full-text-search) indexing
- **Distributed locks**: Coordinates ACME certificate operations across instances

## Related Repositories

- [WildDuck](https://github.com/zone-eu/wildduck) — Core IMAP/POP3/API server
- [Kirin](https://github.com/zone-eu/kirin) — TypeScript inbound SMTP server
- [kirin-plugin-wildduck](https://github.com/zone-eu/kirin-plugin-wildduck) — Kirin delivery plugin for WildDuck
- [Haraka](https://github.com/haraka/Haraka) — SMTP server framework
- [haraka-plugin-wildduck](https://github.com/zone-eu/haraka-plugin-wildduck) — Haraka plugin for WildDuck integration
- [ZoneMTA](https://github.com/zone-eu/zone-mta) — Outbound SMTP relay
- [zonemta-wildduck](https://github.com/zone-eu/zonemta-wildduck) — ZoneMTA plugin for WildDuck integration
- [wildduck-dockerized](https://github.com/nodemailer/wildduck-dockerized) — Docker Compose setup for the full suite
