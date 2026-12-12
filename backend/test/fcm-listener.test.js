import test from 'node:test';
import assert from 'node:assert/strict';
import { readPairingData } from '../src/fcm-listener.js';

test('normalizes rustplus.js FCM pairing notification data', () => {
  const result = readPairingData({ data: { id: 'server-1', ip: 'rust.example', port: '28017', playerId: '7656119', playerToken: '-123', name: 'Test' } });
  assert.deepEqual(result, { serverId: 'server-1', serverIp: 'rust.example', appPort: 28017, steamId: '7656119', playerToken: '-123', serverName: 'Test' });
});

test('ignores non-pairing notifications without credentials', () => {
  assert.equal(readPairingData({ data: { type: 'login', playerId: '7656119' } }), null);
});
