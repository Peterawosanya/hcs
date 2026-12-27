import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createSandbox } from './bytid.mjs';

const page = readFileSync(new URL('./bytid-sandbox.html', import.meta.url));
const script = readFileSync(new URL('./bytid-sandbox-page.js', import.meta.url));
const fixtures = {
  found: '00000000001',
  missing: '00000000000',
  unavailable: '00000000099',
  mismatch: '00000000098',
};

export function createSandboxServer({ key, request }) {
  const bytid = createSandbox({ key, request });
  let running = false;

  return createServer({ requestTimeout: 5000, headersTimeout: 5000 }, async (req, res) => {
    const address = req.socket.localAddress;
    const host = '127.0.0.1:' + req.socket.localPort;
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
    const json = (status, body) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(body));
    };

    if (address !== '127.0.0.1' || req.headers.host !== host)
      return json(403, { error: 'Open the sandbox using its localhost URL.' });

    if (req.method === 'GET' && req.url === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(page);
    }
    if (req.method === 'GET' && req.url === '/sandbox.js') {
      res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' });
      return res.end(script);
    }
    if (req.method !== 'POST' || req.url !== '/api/bytid/check')
      return json(404, { error: 'Route not found.' });
    if (req.headers.origin !== 'http://' + host ||
        req.headers['content-type'] !== 'application/json')
      return json(403, { error: 'Use the local sandbox page to run checks.' });

    let input;
    try {
      const chunks = [];
      let length = 0;
      for await (const chunk of req.iterator({ destroyOnReturn: false })) {
        length += chunk.length;
        if (length > 512) {
          req.resume();
          return json(413, { error: 'Request too large.' });
        }
        chunks.push(chunk);
      }
      input = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch {
      return json(400, { error: 'Invalid JSON.' });
    }

    if (!input || Object.keys(input).length !== 4 ||
        !['bvn', 'nin'].includes(input.method) ||
        !['lookup', 'face'].includes(input.flow) ||
        !Object.hasOwn(fixtures, input.scenario) || input.consent !== true ||
        (input.scenario === 'mismatch' && input.flow !== 'face'))
      return json(400, { error: 'Select a supported synthetic check and confirm consent.' });

    if (running) return json(409, { error: 'A sandbox check is already running.' });
    running = true;
    const attempt = {
      method: input.method,
      number: fixtures[input.scenario],
      reference: randomUUID(),
      consent: true,
    };
    try {
      if (input.flow === 'lookup')
        return json(200, { status: await bytid.lookup(attempt) });

      const { id } = await bytid.begin(attempt);
      await bytid.simulate(id, 'passed');
      return json(200, { status: await bytid.finish({ ...attempt, id }) });
    } catch {
      return json(502, { error: 'BytID did not complete the check. Confirm the sandbox key and service access in BytID.' });
    } finally {
      running = false;
    }
  });
}

if (import.meta.main) {
  const key = process.env.BYTID_SANDBOX_KEY;
  if (!/^uvk_test_[a-zA-Z0-9_-]+$/.test(key ?? '')) {
    console.error('Set BYTID_SANDBOX_KEY to your sandbox key in .env.bytid.local.');
    process.exitCode = 1;
  } else {
    const server = createSandboxServer({ key });
    server.listen(4179, '127.0.0.1', () => {
      console.log('HCS BytID sandbox is available at http://127.0.0.1:4179/');
    });
  }
}
