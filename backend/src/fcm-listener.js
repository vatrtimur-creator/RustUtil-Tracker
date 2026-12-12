import { EventEmitter } from 'node:events';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import PushReceiverClient from '@liamcottle/push-receiver/src/client.js';

function readPairingData(message) {
  const source = message?.data ?? message?.notification?.data ?? message;
  const values = source && typeof source === 'object' ? source : {};
  const nested = typeof values.data === 'string' ? (() => { try { return JSON.parse(values.data); } catch { return {}; } })() : (values.data ?? {});
  const merged = { ...values, ...nested };
  const result = {
    serverId: merged.id ?? merged.serverId,
    serverIp: merged.ip ?? merged.serverIp,
    appPort: Number(merged.port ?? merged.appPort),
    steamId: String(merged.playerId ?? merged.steamId ?? ''),
    playerToken: merged.playerToken,
    serverName: merged.name,
  };
  return result.steamId && result.playerToken && result.serverIp && Number.isInteger(result.appPort) ? result : null;
}

export class RustPlusFcmListener extends EventEmitter {
  constructor({ configPath, userId, pairing, notificationTimeoutMs = 300000 } = {}) {
    super(); this.configPath = path.resolve(configPath); this.userId = userId; this.pairing = pairing; this.notificationTimeoutMs = notificationTimeoutMs; this.client = null; this.waiters = new Set(); this.recent = new Map();
  }
  async loadConfig() { const config = JSON.parse(await fs.readFile(this.configPath, 'utf8')); await fs.chmod(this.configPath, 0o600); if (!config.fcm_credentials?.gcm?.androidId || !config.fcm_credentials.gcm.securityToken) throw new Error('FCM credentials missing; run rustplus fcm-register first'); return config; }
  async start() { const config = await this.loadConfig(); this.client = new PushReceiverClient(config.fcm_credentials.gcm.androidId, config.fcm_credentials.gcm.securityToken, []); this.client.on('ON_DATA_RECEIVED', (message) => this.#receive(message)); await this.client.connect(); this.emit('started'); return this; }
  #receive(message) { const pairing = readPairingData(message); if (!pairing) return; const cacheKey = `${pairing.serverIp}:${pairing.appPort}`; this.recent.set(cacheKey, { pairing, expiresAt: Date.now() + this.notificationTimeoutMs }); this.emit('pairing', pairing); for (const waiter of this.waiters) { if (waiter.serverIp === pairing.serverIp && waiter.appPort === pairing.appPort) { clearTimeout(waiter.timer); this.waiters.delete(waiter); waiter.resolve({ ...pairing }); } } }
  resolveFor({ serverIp, appPort }) { const normalizedPort = Number(appPort); const cacheKey = `${serverIp}:${normalizedPort}`; const cached = this.recent.get(cacheKey); if (cached && cached.expiresAt > Date.now()) { this.recent.delete(cacheKey); return Promise.resolve({ ...cached.pairing }); } return new Promise((resolve, reject) => { const waiter = { serverIp, appPort: normalizedPort, resolve, reject, timer: setTimeout(() => { this.waiters.delete(waiter); reject(Object.assign(new Error('Pairing notification timeout'), { code: 'PAIRING_FAILED' })); }, this.notificationTimeoutMs) }; this.waiters.add(waiter); }); }
  stop() { this.client?.destroy(); this.client = null; for (const waiter of this.waiters) { clearTimeout(waiter.timer); waiter.reject(new Error('FCM listener stopped')); } this.waiters.clear(); }
}

export { readPairingData };
