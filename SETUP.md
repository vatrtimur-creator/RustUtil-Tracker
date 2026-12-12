# RustUtil Tracker: production setup

The public dashboard is available at `https://vatrtimur-creator.github.io/RustUtil-Tracker/`.

The frontend uses the existing Cloudflare Worker at `https://rustplus-bridge.vatrtimur.workers.dev`. The Worker reports `pairing-required` until a user has authenticated through Steam and completed a legitimate Rust+ pairing flow. The long-lived Node connector is now implemented in [`backend/`](backend/README.md).

## For a user

1. Open the Pages URL and choose **Войти через Steam**.
2. Keep the Steam session in the same browser.
3. Run the account's private Rust+ connector and pairing listener, or use an always-on Node host configured for that account.
4. In Rust, open **Esc → Rust+ → Pair with Server**.
5. Return to the dashboard and refresh.

The browser never asks for an IP, port, Rust+ player token, QR code, Steam password or Steam Guard code. Each account receives only its own server list and tracker state.

## Important hosting limitation

A free Cloudflare Worker can proxy and authenticate requests, but it cannot run the Node Rust+ process itself. The connector must run on an always-on Node-capable machine. Until it is running, the UI intentionally shows `pairing_required` or `not_connected`.

For the connector, run `npm ci` in `backend/`, then register the Rust+ account once with `npx @liamcottle/rustplus.js --config-file=./data/rustplus.config.json fcm-register`. Start the backend with `RUSTPLUS_CONFIG_PATH=./data/rustplus.config.json` and `RUSTPLUS_PAIRING_USER_ID=<authenticated-user-id>`. The listener consumes real FCM pairing notifications and keeps the player token out of the browser.

The Worker can call `POST /v1/accounts/<SteamID64>/refresh` and `GET /v1/accounts/<SteamID64>/state` with `x-connector-secret`. Set the same long random value as `CONNECTOR_SHARED_SECRET` on the backend and `RUSTPLUS_CONNECTOR_SECRET` in Worker secrets. The backend rejects invalid SteamID64 values and never accepts an account identifier from the browser directly.

When connected, the dashboard requests account state once per hour and also refreshes when the tab becomes visible again. Each request wakes the Worker for that request; it does not keep a Worker process running.

## On-demand Render wake

The Rust+ tab includes **Запустить / проверить connector**. It calls the authenticated Worker route `POST /account/rustplus/wake`. The Worker first requests the connector `/health` endpoint (which wakes a sleeping Render web service), then requests `/v1/accounts/<SteamID64>/refresh`. The Steam session supplies the SteamID64; the browser cannot choose another account.

The Worker route must be deployed in the production Worker and must use the existing `RUSTPLUS_CONNECTOR_URL` and `RUSTPLUS_CONNECTOR_SECRET` variables. Render must expose the connector as an HTTPS web service and define `CONNECTOR_SHARED_SECRET`, `CONNECTOR_DATA_KEY`, and a persistent data strategy. Render Free can sleep again after inactivity, so this is on-demand collection, not continuous background monitoring. The UI only changes to connected when the backend confirms it; it never fabricates online status.
