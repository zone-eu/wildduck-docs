---
sidebar_position: 3
title: Inbound SMTP
---

# Inbound SMTP

![Inbound SMTP](/img/sprites/retrieving_mail.png)


[Kirin](https://github.com/zone-eu/kirin) is the Zone Mail Suite’s newer inbound SMTP server and the recommended alternative to Haraka for new WildDuck deployments. It receives internet mail on port 25 and hands it to the WildDuck delivery plugin. The [WildDuck Docker Compose stack](https://github.com/nodemailer/wildduck-dockerized#kirin-and-its-plugins) uses Kirin by default.

## Kirin

Kirin is written in strict TypeScript and built on [`smtp-server`](https://www.npmjs.com/package/smtp-server). Its focused receiver is designed for fast inbound SMTP processing.

- **Container-native scaling.** Kirin runs one process per container, handles shutdown signals, and calls plugin shutdown hooks. Scale the receiver with Kubernetes replicas or another external supervisor.
- **Environment-based configuration.** Kirin supports `APPCONF_` overrides for deployment settings. Haraka deployments typically manage settings through files in the server’s configuration directory. With Kirin, you can reuse the same image and set values such as `APPCONF_smtp_name` and `APPCONF_smtp_maxClients` in your deployment environment.
- **Typed, ZoneMTA-compatible receiver hooks.** Plugins can extend SMTP processing from connection through message delivery. The `@zone-eu/kirin` package includes TypeScript declarations and supports both ESM and CommonJS.
- **WildDuck delivery.** The delivery plugin resolves recipients, rate-limits by recipient and IP, and processes SPF, DKIM, DMARC, ARC, and BIMI. It applies WildDuck filters, forwarding, and autoreplies, supports S/MIME and OpenPGP encryption using recipient settings, and can send Apple push notifications. Attachments use WildDuck’s GridFS or S3 backend. [WildDuck delivery plugin](https://github.com/zone-eu/kirin-plugin-wildduck)
- **Rspamd integration.** The scanner passes SMTP session metadata to Rspamd and supports immediate SMTP rejection or temporary deferral. You can choose how Kirin handles scanner outages. [Spam filtering](/docs/architecture/spam-filtering#kirin)

### Run Kirin

For a complete mail server with both delivery and spam filtering configured, use the [WildDuck Docker Compose setup](/docs/getting-started/installation#docker).

To try the receiver on its own, run these commands from a Kirin checkout:

```bash
npm ci
npm start
```

Kirin itself requires Node.js 20 or newer. Use Node.js **22.19.0 or later** with the WildDuck delivery plugin. The development listener binds to `127.0.0.1:2525` with AUTH, STARTTLS, and delivery plugins disabled. [Kirin README](https://github.com/zone-eu/kirin#quick-start)

### Configure Kirin for WildDuck

Install the WildDuck delivery plugin under the directory configured by `plugins.pluginsPath` and explicitly enable it in the TOML configuration under `config/plugins/`. Use the plugin’s sample for MongoDB, Redis, and delivery settings. Match WildDuck’s database and attachment settings, and share `sender.loopSecret` if you use forwarding loop detection. [WildDuck plugin configuration](https://github.com/zone-eu/kirin-plugin-wildduck/blob/main/config/wildduck.toml)

Supply deployment settings with `NODE_CONFIG_PATH=/etc/kirin.toml npm start` or `npm start -- --config=/etc/kirin.toml`. Environment overrides apply to existing settings, use underscores in place of dots, and preserve key capitalization. For example, `APPCONF_smtp_maxClients=100` overrides `smtp.maxClients`. Config files supply the base values, environment variables override them, and command-line flags have the final say. Use `npm run show-config` to inspect the merged settings. [Kirin configuration](https://github.com/zone-eu/kirin#configuration)

Make Kirin reachable on TCP port 25, either directly or through your container port mapping or load balancer. Set `smtp.name` to the SMTP hostname and point your domain’s MX record at that hostname. For STARTTLS, set `smtp.disableSTARTTLS = false` and provide PEM files through `smtp.tls.keyPath` and `smtp.tls.certPath`. Kirin buffers each message’s DATA in memory, so set both `smtp.size` and `smtp.maxClients` for the memory available to each replica. [TLS settings](https://github.com/zone-eu/kirin#tls-and-authentication) · [Message buffering](https://github.com/zone-eu/kirin#message-buffering)

## Haraka

Existing deployments can use [Haraka](https://haraka.github.io/) with [haraka-plugin-wildduck](https://github.com/zone-eu/haraka-plugin-wildduck) to receive email on port 25 and deliver it to WildDuck.

### Role in the Mail Suite

Haraka is the MX (Mail Exchanger) for your domains. When external mail servers send email to your users, they connect to Haraka via SMTP. The haraka-plugin-wildduck plugin handles the integration with WildDuck's database.

The plugin must be the **only delivery plugin** enabled in Haraka — it replaces Haraka's default queue/delivery mechanism with direct MongoDB storage.

### Message Processing Pipeline

When a message arrives, haraka-plugin-wildduck performs the following steps:

1. **Recipient validation** — Checks that the recipient address exists in the WildDuck users database. Invalid addresses are rejected at the SMTP level.
2. **Quota checking** — Verifies the recipient has sufficient storage quota before accepting the message. Over-quota recipients are rejected.
3. **Spam filtering** — If Rspamd is configured, the message is scanned for spam (see [Rspamd with Haraka](/docs/architecture/spam-filtering#haraka)).
4. **Email authentication** — SPF, DKIM, DMARC, and ARC verification results are evaluated (via the [mailauth](https://github.com/postalsys/mailauth) library).
5. **Filter processing** — User-defined filters are applied (forwarding, folder routing, discarding, etc.).
6. **Autoreply** — If the recipient has an active autoreply/vacation message, a reply is queued.
7. **Message storage** — The message is parsed into MongoDB, with deduplicated attachment payloads in the configured GridFS or S3 backend.
8. **IMAP notification** — A notification is published via Redis pub/sub so connected IMAP clients are immediately alerted about the new message.

### Spam Routing

When Rspamd is enabled, the plugin reads Rspamd headers from the scanned message:

- Messages above the spam threshold are delivered to the **Junk** folder
- Messages below the threshold are delivered to **INBOX** (or the folder specified by filters)

### Configuration

The plugin is configured via Haraka's plugin configuration system. Key settings include:

- MongoDB and Redis connection strings (should match WildDuck's configuration)
- Rspamd integration settings
- Rate limiting for inbound recipients
- Maximum message size
- Attachment backend settings, including S3 access when used (see [Attachment Storage](/docs/operations/attachment-storage))

### Related Links

- [Haraka SMTP Server](https://github.com/haraka/Haraka)
- [haraka-plugin-wildduck](https://github.com/nodemailer/haraka-plugin-wildduck)
- [haraka-plugin-rspamd](https://github.com/haraka/haraka-plugin-rspamd) — for spam filtering integration
