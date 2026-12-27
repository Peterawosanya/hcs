import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import { createSandboxServer } from './bytid-sandbox.mjs';

test('local sandbox runs only synthetic BytID checks and exposes status only', async (t) => {
  const id = '00000000-0000-4000-8000-000000000001';
  const calls = [];
  let faceReference;
  const server = createSandboxServer({
    key: 'uvk_test_fixture',
    request: async (url, options) => {
      const path = new URL(url).pathname;
      const body = options.body && JSON.parse(options.body);
      calls.push({ path, body });
      assert.equal(options.headers.Authorization, 'Bearer uvk_test_fixture');
      const data = { environment: 'test' };
      if (path === '/v1/liveness/sessions') {
        faceReference = body.reference;
        Object.assign(data, { id, reference: faceReference, status: 'pending',
          url: 'https://verify.elasto.ng/liveness/' + id + '#sample' });
      } else if (path.endsWith('/simulate') || path.endsWith(id)) {
        Object.assign(data, { id, reference: faceReference, status: 'passed',
          live: true, usable_for_face_match: true });
      } else {
        Object.assign(data, { reference: body.reference,
          status: 'verified', data: { bvn: '00000000001' } });
        if (path.endsWith('/face-match')) {
          assert.equal(body.liveness_session_id, id);
          data.service = 'nin_face_match';
          data.face_match = { status: 'not_matched' };
        } else {
          data.service = 'bvn';
        }
      }
      return Response.json({ success: true, data });
    },
  });
  server.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  const check = (body, source = origin) => fetch(origin + '/api/bytid/check', {
    method: 'POST',
    headers: { Origin: source, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const lookup = { method: 'bvn', flow: 'lookup', scenario: 'found', consent: true };

  const page = await fetch(origin);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /HCS BytID Sandbox/);
  assert.equal((await check(lookup, 'https://example.test')).status, 403);
  assert.equal((await check({ ...lookup, number: '00000000097' })).status, 400);
  assert.equal((await check({ ...lookup, consent: false })).status, 400);
  assert.equal(calls.length, 0);

  assert.deepEqual(await (await check(lookup)).json(), { status: 'verified' });
  assert.equal(calls[0].body.id_number, '00000000001');
  assert.deepEqual(await (await check({
    method: 'nin', flow: 'face', scenario: 'mismatch', consent: true,
  })).json(), { status: 'mismatch' });
  assert.equal(calls.at(-1).body.id_number, '00000000098');
  assert.deepEqual(calls.map(({ path }) => path), [
    '/v1/identity/bvn',
    '/v1/liveness/sessions',
    '/v1/liveness/sessions/' + id + '/simulate',
    '/v1/liveness/sessions/' + id,
    '/v1/identity/nin/face-match',
  ]);
});

test('local sandbox rejects live keys', () => {
  assert.throws(() => createSandboxServer({ key: 'uvk_live_fixture' }), /Sandbox key required/);
});
