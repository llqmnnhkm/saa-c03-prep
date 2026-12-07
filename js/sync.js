// Cloud sync through Firebase Auth (email + password) and Firestore, using
// their REST APIs so the app ships no SDK. One document per user,
// users/{uid}, holds the synced progress as a JSON string.
//
// Rules that protect the data:
//  - Nothing is pushed until a pull and merge has finished, so a fresh
//    device can never overwrite the cloud copy with empty progress.
//  - In-progress sessions and settings stay on the device.
import { FIREBASE } from './firebase-config.js';
import { store, setSaveHook } from './store.js';

const AUTH_KEY = 'saa-prep.auth';
const ID = 'https://identitytoolkit.googleapis.com/v1/accounts:';
const TOKEN = 'https://securetoken.googleapis.com/v1/token';

export const configured = !!(FIREBASE && FIREBASE.apiKey && FIREBASE.projectId);

/* ------------------------------------------------------------ merging -- */

const newer = (a, b) => (a?.at || 0) >= (b?.at || 0);
const lastAt = answers => Object.values(answers || {}).reduce((m, a) => Math.max(m, a.at || 0), 0);

/**
 * Merge two copies of synced progress. Per record, the newer `at` wins
 * (answers carry their review schedule with them). Exams are combined by id.
 * Anything older than a progress reset on either side is dropped.
 * shortcut: answer counts (seen/correct) come from the newer record only, so
 * answering the same question on two offline devices undercounts; fine while
 * devices sync on open, upgrade to per-device counters if that changes.
 */
export function mergeProgress(local = {}, remote = {}) {
  const resetAt = Math.max(local.resetAt || 0, remote.resetAt || 0);
  const keep = r => !resetAt || (r?.at || 0) > resetAt;
  const byNewest = (a = {}, b = {}) => {
    const out = {};
    for (const [k, v] of Object.entries(b)) if (keep(v)) out[k] = v;
    for (const [k, v] of Object.entries(a)) if (keep(v) && (!out[k] || newer(v, out[k]))) out[k] = v;
    return out;
  };
  const exams = new Map();
  [...(remote.exams || []), ...(local.exams || [])].filter(keep).forEach(e => exams.set(e.id, e));
  const labs = {};
  for (const src of [remote.labs || {}, local.labs || {}]) {
    for (const [k, v] of Object.entries(src)) {
      if (!keep(v)) continue;
      const cur = labs[k];
      labs[k] = !cur ? v : { best: Math.max(cur.best, v.best), total: v.total, at: Math.max(cur.at || 0, v.at || 0) };
    }
  }
  const answers = byNewest(local.answers, remote.answers);
  // Readiness history comes from whichever copy answered most recently.
  const lLast = lastAt(local.answers), rLast = lastAt(remote.answers);
  const recentSrc = lLast >= rLast ? local : remote;
  return {
    answers,
    cards: byNewest(local.cards, remote.cards),
    exams: [...exams.values()].sort((a, b) => b.at - a.at).slice(0, 30),
    labs,
    recent: Object.keys(answers).length ? { ...(recentSrc.recent || {}) } : {},
    resetAt,
  };
}

const pickSynced = s => ({ answers: s.answers || {}, cards: s.cards || {}, exams: s.exams || [], labs: s.labs || {}, recent: s.recent || {}, resetAt: s.resetAt || 0 });
// Compare with object keys sorted, so the same data in a different key order counts as equal.
const canon = v => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));
const same = (a, b) => canon(a) === canon(b);

/* --------------------------------------------------------------- auth -- */

let auth = load();
function load() {
  try { return JSON.parse(localStorage.getItem(AUTH_KEY)) || null; } catch { return null; }
}
function saveAuth(a) {
  auth = a;
  try { a ? localStorage.setItem(AUTH_KEY, JSON.stringify(a)) : localStorage.removeItem(AUTH_KEY); } catch { /* storage unavailable */ }
}

const MESSAGES = {
  EMAIL_EXISTS: 'An account with this email already exists. Sign in instead.',
  EMAIL_NOT_FOUND: 'Wrong email or password.',
  INVALID_PASSWORD: 'Wrong email or password.',
  INVALID_LOGIN_CREDENTIALS: 'Wrong email or password.',
  INVALID_EMAIL: 'That email address doesn’t look right.',
  MISSING_PASSWORD: 'Enter a password.',
  WEAK_PASSWORD: 'Use a password with at least 6 characters.',
  USER_DISABLED: 'This account has been disabled.',
  TOO_MANY_ATTEMPTS_TRY_LATER: 'Too many attempts. Wait a few minutes and try again.',
  OPERATION_NOT_ALLOWED: 'Email sign-in isn’t enabled in the Firebase project yet.',
  PASSWORD_LOGIN_DISABLED: 'Email sign-in isn’t enabled in the Firebase project yet.',
};

async function call(url, body, form = false) {
  let res;
  try {
    res = await fetch(url, form
      ? { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(body) }
      : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  } catch {
    throw new Error('You’re offline. Try again when you’re connected.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const code = String(data.error?.message || '').split(' ')[0];
    const err = new Error(MESSAGES[code] || `Sign-in failed (${code || res.status}).`);
    err.code = code;
    throw err;
  }
  return data;
}

const session = d => ({ uid: d.localId || d.user_id, email: d.email, idToken: d.idToken || d.id_token, refreshToken: d.refreshToken || d.refresh_token, exp: Date.now() + (+(d.expiresIn || d.expires_in) - 60) * 1000 });

export const user = () => auth && { email: auth.email, uid: auth.uid };

export async function signIn(email, password, create = false) {
  const d = await call(`${ID}${create ? 'signUp' : 'signInWithPassword'}?key=${FIREBASE.apiKey}`, { email, password, returnSecureToken: true });
  saveAuth({ ...session(d), email: d.email || email });
  await syncNow();
}

export const resetPassword = email => call(`${ID}sendOobCode?key=${FIREBASE.apiKey}`, { requestType: 'PASSWORD_RESET', email });

export function signOut() {
  saveAuth(null);
  state.at = null;
  notify();
}

async function token() {
  if (!auth) throw new Error('Not signed in');
  if (Date.now() < auth.exp) return auth.idToken;
  try {
    const d = await call(`${TOKEN}?key=${FIREBASE.apiKey}`, { grant_type: 'refresh_token', refresh_token: auth.refreshToken }, true);
    saveAuth({ ...auth, ...session(d), email: auth.email });
    return auth.idToken;
  } catch (e) {
    // A revoked or expired refresh token means signing in again.
    if (e.code && e.code !== 'TOO_MANY_ATTEMPTS_TRY_LATER') signOut();
    throw e;
  }
}

/* ----------------------------------------------------------- firestore -- */

const RULES_MSG = 'The cloud copy is blocked by Firestore rules. Publish the rules from firestore.rules in the Firebase console.';
const docUrl = () => `https://firestore.googleapis.com/v1/projects/${FIREBASE.projectId}/databases/(default)/documents/users/${auth.uid}`;

async function readRemote() {
  const res = await fetch(docUrl(), { headers: { Authorization: `Bearer ${await token()}` } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(res.status === 403 ? RULES_MSG : `Couldn’t read your cloud copy (${res.status}).`);
  const doc = await res.json();
  return JSON.parse(doc.fields?.data?.stringValue || '{}');
}

async function writeRemote(data) {
  const res = await fetch(docUrl(), {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${await token()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: { data: { stringValue: JSON.stringify(data) }, updatedAt: { integerValue: String(Date.now()) } } }),
  });
  if (!res.ok) throw new Error(res.status === 403 ? RULES_MSG : `Couldn’t save to the cloud (${res.status}).`);
}

/* ---------------------------------------------------------------- sync -- */

// status: 'off' | 'syncing' | 'ok' | 'error'
export const state = { status: 'off', at: null, error: '' };
const listeners = new Set();
export const onChange = fn => { listeners.add(fn); return () => listeners.delete(fn); };
function notify() {
  if (!auth) { state.status = 'off'; state.error = ''; }
  listeners.forEach(fn => fn(state));
}

let running = null;
let pushTimer = 0;
let onPulled = null;
let dirty = false; // a local change arrived while a sync was running

/** Pull, merge into this device, then push the merged copy if it changed. */
export function syncNow() {
  if (!configured || !auth) return Promise.resolve();
  if (running) return running;
  running = (async () => {
    state.status = 'syncing';
    notify();
    try {
      const remote = await readRemote();
      // Merge into progress as it is now, so an answer made during the request isn't lost.
      let merged, changed = false;
      store.update(s => {
        const local = pickSynced(s);
        merged = mergeProgress(local, remote || {});
        changed = !same(merged, local);
        if (changed) Object.assign(s, merged);
      }, true);
      if (!remote || !same(merged, mergeProgress(remote, {}))) await writeRemote(merged);
      state.status = 'ok';
      state.at = Date.now();
      state.error = '';
      if (changed) onPulled?.();
    } catch (e) {
      state.status = auth ? 'error' : 'off';
      state.error = e.message;
    } finally {
      running = null;
      notify();
      if (dirty && auth) { dirty = false; syncNow(); }
    }
  })();
  return running;
}

/**
 * After a local change: sync a few seconds later. Always pull and merge
 * first (never a blind write), so two open devices can't overwrite each
 * other or undo a reset made elsewhere.
 */
function schedulePush() {
  if (!configured || !auth) return;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => { if (running) dirty = true; else syncNow(); }, 2500);
}

/** Start syncing. refresh() runs when a pull brought in changes from another device. */
export function initSync(refresh) {
  if (!configured) return;
  onPulled = refresh;
  setSaveHook(schedulePush);
  const pull = () => auth && syncNow();
  pull();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') pull(); });
  window.addEventListener('online', pull);
}
