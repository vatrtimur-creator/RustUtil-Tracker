# Rust+ backend

Long-lived Node.js backend for RustUtil Tracker. It uses the verified `@liamcottle/rustplus.js@2.5.0` API and connects directly to `serverIp:app.port` with `new RustPlus(ip, port, steamId, playerToken)`.

Run on Railway, Fly.io, VPS or Docker, not request-scoped serverless. Set `RUSTPLUS_CREDENTIAL_KEY` (32+ characters) and `RUSTPLUS_AUTH_TOKENS=token:user-id`. All `/rustplus/*` endpoints require `Authorization: Bearer token`; `/health` is public. Credentials are AES-256-GCM encrypted and never returned to the frontend.

Endpoints: `POST /rustplus/pair/start`, `POST /rustplus/pair/complete`, `GET /rustplus/servers`, `GET /rustplus/servers/:id/status`, `POST /rustplus/servers/:id/connect`, `POST /rustplus/servers/:id/disconnect`, `DELETE /rustplus/servers/:id`.

For the existing Cloudflare Worker, compatibility endpoints are also available: `POST /v1/accounts/:steamId/refresh` and `GET /v1/accounts/:steamId/state`. They require `x-connector-secret: $CONNECTOR_SHARED_SECRET`, validate a 17-digit SteamID64, match only servers whose encrypted credentials contain that SteamID64, and never return `playerToken`.

Pairing sessions are one-time and expire after five minutes. Completion intentionally requires a server-side FCM/Companion notification resolver that supplies the real `playerId`, `playerToken`, `ip` and `port`; no unverified `rustplusapi` or `RustPlusClient` API is used.

## FCM pairing listener

The listener uses the same `@liamcottle/push-receiver` flow shipped by `rustplus.js` 2.5.0. On a persistent host, perform the one-time account registration with the verified CLI:

```bash
npx @liamcottle/rustplus.js --config-file=./data/rustplus.config.json fcm-register
```

This links Steam/Rust+, registers the Expo push token with Facepunch and saves FCM credentials. The backend then starts the real listener when `RUSTPLUS_CONFIG_PATH` and `RUSTPLUS_PAIRING_USER_ID` are set. It parses only pairing notifications containing `playerId`, `playerToken`, `ip` and `port`, buffers them for five minutes, and resolves the matching `/pair/complete` request. The config file must be `0600` and must never be committed.
