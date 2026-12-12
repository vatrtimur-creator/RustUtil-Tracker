# Railway deployment

The repository contains `Dockerfile.railway` and `railway.json` for deploying the Rust+ connector from the monorepo root.

## Create the service

1. Create a Railway project and add a service from the GitHub repository `vatrtimur-creator/RustUtil-Tracker`.
2. Railway will use `railway.json` and build `Dockerfile.railway`.
3. Generate a public domain for the service. The resulting URL is the value for Cloudflare Worker's `RUSTPLUS_CONNECTOR_URL`.
4. Add a Railway Volume mounted at `/data`. The encrypted credential store and FCM config file use this path.

## Variables

Set these variables in Railway's Variables tab. Do not commit their values:

```text
RUSTPLUS_CREDENTIAL_KEY=<random 32+ character encryption key>
CONNECTOR_SHARED_SECRET=<same secret configured in the Cloudflare Worker>
RUSTPLUS_PAIRING_USER_ID=<Rust+ account/user id used by the FCM config>
RUSTPLUS_CONFIG_JSON=<complete push-receiver config JSON>
RUSTPLUS_CONFIG_PATH=/data/fcm-config.json
RUSTPLUS_STORE_PATH=/data/rustplus.json
RUSTPLUS_MAX_CONNECTIONS=100
```

`RUSTPLUS_CONFIG_JSON` is written with mode `0600` at startup and is never returned by the API. If a file is used instead, set `RUSTPLUS_CONFIG_PATH` and omit `RUSTPLUS_CONFIG_JSON`.

## Verify

After deployment, check:

```bash
curl https://<railway-domain>/health
```

Expected response contains `"ok":true`. Then set the Cloudflare Worker variables:

```text
RUSTPLUS_CONNECTOR_URL=https://<railway-domain>
RUSTPLUS_CONNECTOR_SECRET=<same CONNECTOR_SHARED_SECRET>
```

The frontend continues using `https://rustplus-bridge.vatrtimur.workers.dev`; it should not call Railway directly.
