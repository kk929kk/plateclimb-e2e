// SPDX-License-Identifier: GPL-3.0-or-later
// Local test receipts only. No real user identifiers or workout contents.
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

const modes = ['ok', 'error', 'fail-once', 'timeout-once'];

export function receiptServer(mode = 'ok', delay = 0, log = console.log) {
  if (!modes.includes(mode) || !Number.isInteger(delay) || delay < 0 || delay > 60000) {
    throw new Error('Usage: npm run mock -- [ok|error|fail-once|timeout-once] [delay-ms 0..60000]');
  }
  const records = new Map();
  let saved = 0;
  return createServer((req, res) => {
    req.resume();
    const send = (status, body) => {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(body));
    };
    if (req.method === 'GET' && req.url === '/status') {
      return send(200, { mode, delay, saved, uniqueKeys: records.size });
    }
    const match = /^\/receipts\/([a-z0-9-]{1,64})$/.exec(req.url);
    if (req.method !== 'PUT' || !match) return send(404, { error: 'Unknown route' });

    const key = match[1];
    const entry = records.get(key) ?? { attempts: 0, saved: false };
    records.set(key, entry);
    const attempt = ++entry.attempts;
    const failed = mode === 'error' || (mode === 'fail-once' && attempt === 1);
    const wait = mode === 'timeout-once' && attempt === 1 ? 5000 : delay;
    // Simulate a committed write whose response can arrive after the client timeout.
    if (!failed && !entry.saved) {
      entry.saved = true;
      saved++;
    }
    const status = failed ? 500 : 200;
    log(JSON.stringify({ at: new Date().toISOString(), key, attempt, status, delayMs: wait, saved }));
    const timer = setTimeout(() => send(status, { saved: !failed }), wait);
    res.once('close', () => clearTimeout(timer));
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode = 'ok', delay = '0'] = process.argv.slice(2);
  receiptServer(mode, Number(delay)).listen(43121, '127.0.0.1', () => {
    console.log('PlateClimb E2E mock on http://127.0.0.1:43121/status', mode);
  });
}
