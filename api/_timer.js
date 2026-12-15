/* A timer for the Hub's server: Google Cloud Tasks, in the same Google project
 * as Firebase, so there is no other service and no other key
 * (docs/features/my-day.md). It holds a request and posts it to the Hub at its
 * time. The leading underscore keeps Vercel from serving this file.
 *
 * It signs in with the service account the Hub already has
 * (FIREBASE_SERVICE_ACCOUNT, api/_service-login.js). Two things are set once
 * in the Google console, by Jose: the Cloud Tasks API turned on, and the role
 * Cloud Tasks Admin for that service account. The queue makes itself.
 *
 * Free up to a million operations a month (a call or a delivery is one);
 * holds a task for 30 days at most. cloud.google.com/tasks, read 2026-12-15.
 */
import { serviceAccount, serviceToken } from './_service-login.js';

const SCOPE = 'https://www.googleapis.com/auth/cloud-tasks';
const PLACE = 'us-central1', QUEUE = 'hub-my-day';

function queuePath() {
  const sa = serviceAccount();
  const project = (sa && sa.project) || process.env.FIREBASE_PROJECT_ID || 'language-specialist';
  return `projects/${project}/locations/${PLACE}/queues/${QUEUE}`;
}
async function google(method, path, body) {
  const token = await serviceToken(process.env, fetch, SCOPE);
  const r = await fetch('https://cloudtasks.googleapis.com/v2/' + path, {
    method, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {})
  });
  let error = null;
  if (!r.ok) { try { error = (await r.json()).error; } catch (e) { /* not JSON */ } }
  return { ok: r.ok, status: r.status, error };
}
const switchedOff = e => JSON.stringify(e || '').includes('SERVICE_DISABLED');

let known = null;   // { state, until }: a warm instance asks Google again only now and then
/* { ready: true }, or { ready: false, step } with what is missing:
 *   login  no service account key on the server
 *   api    the Cloud Tasks API is turned off in the Google project
 *   role   the service account may not use it
 * null when Google can't be asked right now. */
export async function timerState() {
  if (known && known.until > Date.now()) return known.state;
  const keep = state => { known = { state, until: Date.now() + (state.ready ? 10 * 60 * 1000 : 15 * 1000) }; return state; };
  try {
    if (!serviceAccount()) return keep({ ready: false, step: 'login' });
    const path = queuePath();
    let r = await google('GET', path);
    if (r.status === 404) {
      // The first time. A handful of tries over a few minutes: an alert is no use after that.
      r = await google('POST', path.slice(0, path.lastIndexOf('/')), { name: path, retryConfig: { maxAttempts: 8, minBackoff: '5s', maxBackoff: '60s' } });
      if (r.status === 409) r = { ok: true };
    }
    if (r.ok) return keep({ ready: true });
    if (r.status === 403) return keep({ ready: false, step: switchedOff(r.error) ? 'api' : 'role' });
    console.warn('timer: Google answered', r.status, r.error && r.error.message);
  } catch (e) { console.error('timer:', e.message); }
  return null;
}

// Post `body` to `url` at `at` (ms). The same name twice is one task: the
// second is refused with 409, which is what an answer that got lost needs.
export async function timerSet(name, at, url, body) {
  try {
    const path = queuePath();
    const r = await google('POST', `${path}/tasks`, { task: {
      name: `${path}/tasks/${name}`, scheduleTime: new Date(at).toISOString(), dispatchDeadline: '30s',
      httpRequest: { httpMethod: 'POST', url, headers: { 'Content-Type': 'application/json' }, body: Buffer.from(body).toString('base64') }
    } });
    if (r.ok || r.status === 409) return true;
    if (r.status === 403 || r.status === 404) known = null;   // something was taken away: look again
    console.warn('timer: not set,', r.status, r.error && r.error.message);
  } catch (e) { console.warn('timer:', e.message); }
  return false;
}
// True when it is gone, now or already.
export async function timerCancel(name) {
  try {
    const r = await google('DELETE', `${queuePath()}/tasks/${name}`);
    if (r.ok || r.status === 404) return true;
    if (r.status === 403) known = null;
    console.warn('timer: not cancelled,', r.status, r.error && r.error.message);
  } catch (e) { console.warn('timer:', e.message); }
  return false;
}
export function forgetTimer() { known = null; }
