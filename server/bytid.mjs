// Server-only sandbox adapter. No public HTTP routes or browser credentials.
const root = 'https://api.bytid.com/v1';
const sessionId = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;

export function createSandbox({ key, request = fetch }) {
  if (!/^uvk_test_[a-zA-Z0-9_-]+$/.test(key ?? '')) throw Error('Sandbox key required');
  async function call(path, body) {
    const response = await request(root + path, {
      method: body ? 'POST' : 'GET',
      headers: {Authorization: 'Bearer ' + key, 'Content-Type': 'application/json'},
      body: body ? JSON.stringify(body) : undefined,
      redirect: 'error',
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) throw Error(response.status === 409 ? 'Reconcile reference' : 'Provider unavailable');
    const result = await response.json();
    if (result.success !== true || !result.data || result.data.environment !== 'test') throw Error('Invalid sandbox response');
    return result.data;
  }
  function validate({reference,method,consent}) {
    if (consent !== true || !['nin','bvn'].includes(method) || !/^[a-zA-Z0-9_-]{8,64}$/.test(reference ?? ''))
      throw Error('Invalid verification request');
  }
  return {
    async lookup(attempt) {
      validate(attempt);
      const {method, number, reference} = attempt;
      if (!/^\d{11}$/.test(number ?? '')) throw Error('Invalid identifier');
      const result = await call('/identity/'+method, {id_number:number, reference});
      if (result.reference !== reference || result.service !== method ||
          !['verified', 'not_found', 'failed'].includes(result.status))
        throw Error('Invalid lookup response');
      return result.status;
    },
    async simulate(id, outcome) {
      if (!sessionId.test(id) || !['passed', 'failed', 'expired'].includes(outcome))
        throw Error('Invalid simulation request');
      const session = await call('/liveness/sessions/'+id+'/simulate', {outcome});
      if (session.id !== id || session.status !== outcome)
        throw Error('Invalid simulation response');
    },
    async begin(attempt) {
      validate(attempt);
      const reference = attempt.reference + '-face';
      const session = await call('/liveness/sessions',{reference});
      if (!sessionId.test(session.id) || session.reference !== reference || session.status !== 'pending')
        throw Error('Invalid liveness session');
      const url = new URL(session.url);
      if (!['https://bytid.com','https://verify.elasto.ng'].includes(url.origin) || url.search || url.username || url.password ||
          url.pathname !== '/liveness/'+session.id || !url.hash) throw Error('Unexpected verification URL');
      return {id:session.id,url:url.href};
    },
    // Use an attempt loaded from server storage, never values from redirect parameters.
    async finish(attempt) {
      validate(attempt);
      const {id,method,reference,number} = attempt;
      if (!sessionId.test(id) || typeof number !== 'string' || !/^\d{11}$/.test(number))
        throw Error('Invalid session or identifier');
      const session = await call('/liveness/sessions/'+id);
      if (session.id !== id || session.reference !== reference+'-face') throw Error('Session mismatch');
      if (['expired','failed','pending'].includes(session.status)) return session.status;
      if (session.status !== 'passed' || session.usable_for_face_match !== true || session.live !== true) return 'review';
      const verification = await call('/identity/'+method+'/face-match',{
        id_number:number,liveness_session_id:id,reference:reference+'-match'
      });
      if (verification.reference !== reference+'-match' || verification.service !== method+'_face_match')
        throw Error('Verification mismatch');
      if (['not_found', 'failed'].includes(verification.status)) return verification.status;
      if (verification.status !== 'verified') return 'review';
      if (verification.face_match?.status === 'not_matched') return 'mismatch';
      return verification.face_match?.status === 'matched' ? 'matched' : 'review';
    }
  };
}
