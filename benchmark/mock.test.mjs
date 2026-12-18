// SPDX-License-Identifier: GPL-3.0-or-later
import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import { receiptServer } from './mock.mjs';

async function start(t, mode) {
  const server = receiptServer(mode, 0, () => {});
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => {
    server.close();
    server.closeAllConnections();
  });
  const url = 'http://127.0.0.1:' + server.address().port;
  return {
    put: (key, signal) => fetch(url + '/receipts/' + key, { method: 'PUT', signal }),
    status: () => fetch(url + '/status').then((response) => response.json()),
  };
}

test('a failed attempt can be retried once per independent screen', async (t) => {
  const { put, status } = await start(t, 'fail-once');
  for (const key of ['one', 'two']) {
    assert.equal((await put(key)).status, 500);
    assert.deepEqual(await (await put(key)).json(), { saved: true });
    assert.equal((await put(key)).status, 200);
  }
  assert.equal((await status()).saved, 2);
});

test('an interrupted response and retry create one receipt', async (t) => {
  const { put, status } = await start(t, 'timeout-once');
  await assert.rejects(put('one', AbortSignal.timeout(250)), { name: 'TimeoutError' });
  assert.equal((await status()).saved, 1);
  assert.equal((await put('one')).status, 200);
  assert.equal((await status()).saved, 1);
});

test('permanent errors leave no saved receipts', async (t) => {
  const { put, status } = await start(t, 'error');
  assert.equal((await put('one')).status, 500);
  assert.equal((await put('one')).status, 500);
  assert.equal((await status()).saved, 0);
});

test('duplicate requests do not create a second receipt', async (t) => {
  const { put, status } = await start(t, 'ok');
  await Promise.all([put('one'), put('one')]);
  assert.equal((await status()).saved, 1);
});
