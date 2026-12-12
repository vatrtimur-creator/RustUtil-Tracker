import { createRuntime } from './server.js';
import { RustPlusFcmListener } from './fcm-listener.js';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

async function prepareFcmConfig(env = process.env) {
  if (!env.RUSTPLUS_CONFIG_JSON) return env.RUSTPLUS_CONFIG_PATH;
  const configPath = env.RUSTPLUS_CONFIG_PATH ?? '/data/fcm-config.json';
  await mkdir(path.dirname(configPath), { recursive: true });
  await writeFile(configPath, env.RUSTPLUS_CONFIG_JSON, { mode: 0o600 });
  return configPath;
}

const runtime = createRuntime();
const { app, manager, pairing } = runtime;
let listener = null;
const fcmConfigPath = await prepareFcmConfig();
if (fcmConfigPath && process.env.RUSTPLUS_PAIRING_USER_ID) {
  listener = new RustPlusFcmListener({ configPath: fcmConfigPath, userId: process.env.RUSTPLUS_PAIRING_USER_ID, pairing });
  pairing.resolver = ({ userId, serverIp, appPort }) => {
    if (userId !== process.env.RUSTPLUS_PAIRING_USER_ID) throw Object.assign(new Error('Pairing listener is configured for another user'), { code: 'PAIRING_FAILED' });
    return listener.resolveFor({ serverIp, appPort });
  };
  listener.start().catch((error) => console.error(`FCM listener unavailable: ${error.message}`));
}
const server = app.listen(Number(process.env.PORT ?? 8080), '0.0.0.0', () => console.log('Rust+ backend listening'));
async function shutdown() { listener?.stop(); server.close(async () => { await manager.shutdown(); process.exit(0); }); setTimeout(() => process.exit(1), 10000).unref(); }
process.once('SIGTERM', shutdown); process.once('SIGINT', shutdown);
