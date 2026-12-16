---
sidebar_position: 5
title: Spam Filtering (Rspamd)
---

# Spam Filtering

![Spam Filtering](/img/sprites/phishing_detection.png)


WildDuck integrates with [Rspamd](https://rspamd.com/) for spam detection. Rspamd is a fast, free spam filtering system that uses various techniques including content analysis, DNS blocklists, SPF/DKIM verification, and machine learning.

## How It Works

The inbound SMTP server passes incoming mail to Rspamd before delivery. The scanner returns its score and recommended action.

## Kirin

`kirin-plugin-rspamd` sends messages to Rspamd over TCP or a Unix socket. It includes SMTP metadata such as envelope recipients, HELO, client address, and TLS details. The plugin can reject spam during the SMTP transaction, apply subject and header changes, and share the scan result with the WildDuck delivery plugin. [Kirin Rspamd plugin](https://github.com/zone-eu/kirin-plugin-rspamd)

The [Docker Compose stack](https://github.com/nodemailer/wildduck-dockerized#kirin-and-its-plugins) configures Rspamd with ordering `50` and WildDuck delivery with ordering `100`. For a custom deployment, use the plugin’s sample TOML and keep `smtp.dataHookTimeout` longer than the scanner timeout. By default, mail processing continues if the scanner connection fails or times out. Set `defer.error` or `defer.timeout` to return a temporary SMTP failure for the corresponding condition. [Rspamd plugin settings](https://github.com/zone-eu/kirin-plugin-rspamd#readme)

## Haraka

1. **Haraka receives a message** on the SMTP port
2. **haraka-plugin-rspamd** sends the message to Rspamd for scanning
3. **Rspamd analyzes the message** and returns a spam score and action recommendation
4. **haraka-plugin-wildduck** reads the Rspamd results and routes the message:
   - Messages flagged as spam → **Junk** folder
   - Clean messages → **INBOX** (or the folder specified by user filters)

### Rspamd Scoring

Rspamd assigns a numerical score to each message based on multiple factors:

- Content analysis (spam patterns, phishing detection)
- DNS blocklists (DNSBL/RBL checks)
- SPF, DKIM, and DMARC verification results
- Fuzzy hash matching against known spam
- Bayesian classifier (learns from user actions)
- URL reputation

The haraka-plugin-wildduck uses Rspamd's action recommendations (reject, greylist, add header, no action) to determine how to handle the message.

### Haraka Setup {#setup}

To use Rspamd with WildDuck:

1. Install Rspamd on your server (included in the WildDuck setup script)
2. Enable the [haraka-plugin-rspamd](https://github.com/haraka/haraka-plugin-rspamd) in your Haraka configuration
3. Ensure haraka-plugin-wildduck is configured to read Rspamd results

See the WildDuck [scripted install](https://github.com/zone-eu/wildduck/tree/master/setup) or the [Haraka Docker stack](https://github.com/nodemailer/wildduck-dockerized/tree/master/legacy-haraka) for preconfigured integrations.

## Related Links

- [Rspamd](https://rspamd.com/) — Spam filtering system
- [haraka-plugin-rspamd](https://github.com/haraka/haraka-plugin-rspamd) — Haraka Rspamd integration
