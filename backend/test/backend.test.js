import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs/promises';
import { CredentialStore } from '../src/store.js';
import { PairingService, validateServerAddress } from '../src/pairing.js';
import { ConnectionManager } from '../src/connection-manager.js';
const secret = '0123456789abcdef0123456789abcdef';
async function store() { const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'rustutil-')); return { db: new CredentialStore({ filePath: path.join(dir, 'db.json'), secret }), dir }; }
test('credentials are encrypted and hidden', async () => { const { db, dir } = await store(); const result = await db.saveServer({ userId: 'u', id: 's', steamId: '1', serverIp: 'example.com', appPort: 28017, playerToken: 'secret' }); assert.equal(result.playerToken, undefined); assert.equal((await db.listServers('u'))[0].playerToken, undefined); assert.equal((await db.getServer('s', 'u')).playerToken, 'secret'); assert.equal((await fs.readFile(path.join(dir, 'db.json'), 'utf8')).includes('secret'), false); });
test('pairing is one-time', async () => { const { db } = await store(); const pairing = new PairingService({ store: db, resolver: async () => ({ steamId: '1', playerToken: '2', serverIp: '127.0.0.1', appPort: 28017 }) }); await db.createPairing({ userId: 'u', code: '1234', serverIp: '127.0.0.1', appPort: 28017, expiresAt: Date.now() + 1000 }); assert.equal((await pairing.complete({ userId: 'u', code: '1234' })).playerToken, '2'); await assert.rejects(() => pairing.complete({ userId: 'u', code: '1234' }), { code: 'PAIRING_CODE_EXPIRED' }); });
test('address validation rejects bad ports', () => { assert.deepEqual(validateServerAddress('rust.example', 28017), { serverIp: 'rust.example', appPort: 28017 }); assert.throws(() => validateServerAddress('rust.example', 28016.5), { code: 'INVALID_SERVER_ADDRESS' }); });
test('manager deduplicates connects', async () => { const { db } = await store(); await db.saveServer({ userId: 'u', id: 's', steamId: '1', serverIp: '127.0.0.1', appPort: 28017, playerToken: 't' }); let created = 0; const manager = new ConnectionManager({ store: db, clientFactory: () => { created += 1; const listeners = {}; return { once: (event, cb) => { listeners[event] = cb; }, on: () => {}, connect: () => setImmediate(() => listeners.connected()), disconnect: async () => {} }; } }); const server = await db.getServer('s', 'u'); await Promise.all([manager.connect(server), manager.connect(server)]); assert.equal(created, 1); assert.equal(manager.status('s'), 'connected'); });
