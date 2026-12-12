import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/server.js';

async function runningApp() {
  const manager = { connections: new Map(), status: () => 'disconnected', connect: async () => {}, disconnect: async () => {} };
  const store = { listServersBySteamId: async (steamId) => steamId === '76561198000000000' ? [{ id: 'server-1', rustServerId: 'rust-1', serverIp: '127.0.0.1', appPort: 28017, steamId, lastConnectedAt: null }] : [], listServers: async () => [], getServer: async () => null };
  const app = createApp({ store, manager, pairing: {}, authTokens: new Map(), connectorSecret: 'worker-secret' });
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  return { server, url: `http://127.0.0.1:${server.address().port}` };
}

test('Worker API requires shared secret and validates SteamID64', async () => {
  const { server, url } = await runningApp();
  try {
    let response = await fetch(`${url}/v1/accounts/76561198000000000/state`);
    assert.equal(response.status, 401);
    response = await fetch(`${url}/v1/accounts/not-steam/state`, { headers: { 'x-connector-secret': 'worker-secret' } });
    assert.equal(response.status, 400);
    response = await fetch(`${url}/v1/accounts/76561198000000000/state`, { headers: { 'x-connector-secret': 'worker-secret' } });
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.connected, false);
    assert.equal(body.servers[0].playerToken, undefined);
  } finally { await new Promise((resolve) => server.close(resolve)); }
});
