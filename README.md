# RustUtil Tracker

Independent personal Steam/Rust+ tracker for GitHub Pages.

## Principles

This project is an independent implementation inspired by common Rust tracker workflows. It does not copy RustCheckBot source code, branding, logos, protected assets, or pixel-level layout.

The UI never invents online status, server names, session duration, or events. `not_connected`, `pairing_required`, and `unknown` are intentional states when the verified backend has no data.

The long-lived Rust+ connector is implemented in [`backend/`](backend/README.md). It uses `@liamcottle/rustplus.js@2.5.0`, connects to the configured Rust `app.port`, and keeps `playerToken` server-side and encrypted.

## Data boundaries

- Steam is used for identity, avatar and profile facts.
- Rust+ is used for server telemetry, online state, session start and activity events.
- Every request is account-scoped by the authenticated SteamID64.
- Rust+ tokens stay in the connector/backend flow and are never stored in the browser or sent to chat.

## Local development

Serve this directory with any static HTTPS-capable server. The default backend endpoint is the existing Cloudflare Worker; override it in the browser console/localStorage with `rustutil.api` when using another deployment.
