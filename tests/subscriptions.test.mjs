// Trials and subscriptions, end to end through the API with a local data file, a stand-in for Stripe and one for Resend.
//   npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fi-test-'));
const calls = [], mails = [];
const stripeServer = http.createServer(async (req, res) => {
  let b = ''; for await (const c of req) b += c;
  calls.push({ path: req.url, method: req.method, params: Object.fromEntries(new URLSearchParams(b)) });
  res.setHeader('content-type', 'application/json');
  res.end(JSON.stringify(req.url === '/checkout/sessions' ? { url: 'https://checkout.stripe.test/s1' } : { livemode: false }));
}).listen(0);
await new Promise((ok) => stripeServer.once('listening', ok));
Object.assign(process.env, { FI_DEV_STORE: path.join(dir, 'data.json'), FI_WILDCARD_HOSTING: '1', FI_RELEASES_DIR: path.join(dir, 'releases'),
  FI_STRIPE_API: `http://127.0.0.1:${stripeServer.address().port}`, FI_SECRET: 'test', FI_RESEND_API_KEY: 'x', FI_MAIL_FROM: 'Fun Intended <no-reply@example.com>' });
const realFetch = globalThis.fetch;
// client addresses answer the way vps/server.mjs does, unless they are in `down`
const down = new Set();
async function clientSite(url) {
  const host = new URL(url).hostname, at = !down.has(host) && await resolveSiteHost(host);
  return at ? new Response(`window.FI_CONFIG = ${JSON.stringify({ clientId: at.clientId, site: at.app })};\n`) : new Response('', { status: 404 });
}
globalThis.fetch = (url, o) => (String(url).startsWith('https://us4-site-fun-') ? clientSite(url) : String(url).startsWith('https://api.resend.com') ? (mails.push(JSON.parse(o.body)), Promise.resolve(new Response('{}'))) : realFetch(url, o));
const { handle, resolveSiteHost, sweepSubscriptions } = await import('../apps/backend/api/core.mjs');
test.after(() => { stripeServer.close(); fs.rmSync(dir, { recursive: true, force: true }); });

let token = '';
async function api(p, method = 'GET', body, headers = {}) {
  const r = await handle(new Request(`http://x/api${p}`, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers }, body: body == null ? undefined : typeof body === 'string' ? body : JSON.stringify(body) }));
  return { status: r.status, data: await r.json() };
}
const ok = async (...a) => { const r = await api(...a); assert.equal(r.status, 200, JSON.stringify(r.data)); return r.data; };
const client = async (id) => (await ok('/platform/subs')).clients.find((c) => c.id === id);
const siteUp = async (id) => { const t = token; token = ''; const r = await api(`/site/${id}`); token = t; return r.status === 200; };
const edit = (fn) => { const f = process.env.FI_DEV_STORE, d = JSON.parse(fs.readFileSync(f)); fn(d); fs.writeFileSync(f, JSON.stringify(d)); };
let n = 0;
function hook(type, object, secret = 'whsec_test', id = `evt_${++n}`) {
  const raw = JSON.stringify({ id, type, data: { object } }), t = Math.floor(Date.now() / 1000);
  return api('/stripe/webhook', 'POST', raw, { 'stripe-signature': `t=${t},v1=${crypto.createHmac('sha256', secret).update(`${t}.${raw}`).digest('hex')}` });
}

test('only platform admins can see subscriptions', async () => {
  assert.equal((await api('/platform/subs')).status, 403);
  token = (await ok('/auth/login', 'POST', { email: 'admin@funintended.app', password: 'changeme' })).token;
  const o = await ok('/platform/subs');
  assert.deepEqual(o.clients.map((c) => c.status), ['internal', 'internal']);
});

test('a new trial gets sites, a welcome email with a working link, and no password on screen', async () => {
  const r = await ok('/platform/subs/clients', 'POST', { name: 'Smith Plumbing', planId: 'standard', contactName: 'Jo Smith', contactEmail: 'jo@smith.test', trialDays: 14 });
  assert.equal(r.status, 'trial'); assert.equal(r.email.sent, true); assert.equal(r.credentials.password, undefined);
  assert.equal(r.hosting.state, 'live');
  assert.equal(await siteUp('smith-plumbing'), true);
  const link = mails.at(-1).text.match(/welcome\/([\w-]+)/)[1];
  const info = await ok(`/auth/invite?clientId=smith-plumbing&token=${link}`);
  assert.equal(info.reset, false);
  assert.ok((await ok('/auth/invite', 'POST', { clientId: 'smith-plumbing', token: link, password: 'longenough' })).token);
  assert.equal((await api('/platform/subs/clients', 'POST', { name: 'Smith Plumbing', planId: 'standard', contactEmail: 'a@b.co' })).status, 409);
  assert.equal((await api('/platform/subs/clients', 'POST', { name: 'demo1', planId: 'standard', contactEmail: 'a@b.co' })).status, 409);
});

test('trials remind once, then pause; signed-in people stop too; extending turns them back on', async () => {
  const theirs = (await ok('/auth/login', 'POST', { clientId: 'smith-plumbing', email: 'jo@smith.test', password: 'longenough' })).token;
  const ends = (ms) => edit((d) => { d.subscriptions.clients['smith-plumbing'].trialEndsAt = new Date(Date.now() + ms).toISOString(); });
  ends(2 * 864e5);
  assert.equal((await sweepSubscriptions()).reminded, 1); assert.equal((await sweepSubscriptions()).reminded, 0);
  ends(-1000);
  assert.equal((await sweepSubscriptions()).ended, 1);
  assert.equal((await client('smith-plumbing')).status, 'expired'); assert.equal(await siteUp('smith-plumbing'), false);
  const mine = token; token = theirs;
  assert.equal((await api('/c/smith-plumbing/bootstrap')).status, 403);
  token = mine;
  assert.equal((await api('/platform/subs/clients/smith-plumbing/resume', 'POST', {})).status, 400);
  await ok('/platform/subs/clients/smith-plumbing/extend', 'POST', { days: 7 });
  assert.equal((await client('smith-plumbing')).status, 'trial'); assert.equal(await siteUp('smith-plumbing'), true);
  token = theirs; await ok('/c/smith-plumbing/bootstrap'); token = mine;
});

test('Stripe: keys are write-only, payment makes a client live, cancelling stops the charge', async () => {
  const url = '/platform/subs/clients/smith-plumbing';
  assert.equal((await api(`${url}/payment-link`, 'POST', { planId: 'standard' })).status, 400);
  const plans = await ok('/platform/subs/plans', 'POST', { name: 'Plus', priceMonth: 99, stripePriceMonth: 'price_1' });
  const plan = plans.at(-1).id;
  await ok('/platform/subs/stripe', 'POST', { secret: 'sk_test_abc123', webhook: 'whsec_test' });
  assert.ok(!fs.readFileSync(process.env.FI_DEV_STORE, 'utf8').includes('sk_test_abc123'));
  assert.ok(!JSON.stringify(await ok('/platform/subs')).includes('sk_test'));
  assert.equal((await ok(`${url}/payment-link`, 'POST', { planId: plan, period: 'month', email: true })).url, 'https://checkout.stripe.test/s1');
  assert.equal(calls.at(-1).params['line_items[0][price]'], 'price_1');
  assert.equal((await client('smith-plumbing')).status, 'trial'); // nothing changes until it is paid

  assert.equal((await hook('checkout.session.completed', { client_reference_id: 'smith-plumbing' }, 'whsec_wrong')).status, 400);
  assert.equal((await hook('checkout.session.completed', { client_reference_id: 'smith-plumbing', customer: 'cus_1', subscription: 'sub_1' })).status, 200);
  let c = await client('smith-plumbing');
  assert.equal(c.status, 'active'); assert.equal(c.plan, 'Plus');
  assert.equal((await api('/clients/smith-plumbing', 'DELETE')).status, 409);

  await hook('invoice.payment_failed', { customer: 'cus_1' });
  assert.equal((await client('smith-plumbing')).status, 'past_due'); assert.equal(await siteUp('smith-plumbing'), true);
  await hook('customer.subscription.updated', { id: 'sub_1', customer: 'cus_1', status: 'active', items: { data: [{ current_period_end: 1900000000 }] } });
  c = await client('smith-plumbing'); assert.equal(c.status, 'active'); assert.ok(c.stripe.periodEnd);
  await hook('customer.subscription.deleted', { id: 'sub_old', customer: 'cus_1' });
  assert.equal((await client('smith-plumbing')).status, 'active'); // an older subscription ending changes nothing

  await ok(`${url}/suspend`, 'POST', {});
  await hook('customer.subscription.updated', { id: 'sub_1', customer: 'cus_1', status: 'active' });
  assert.equal((await client('smith-plumbing')).status, 'suspended'); // paused by hand stays paused
  await ok(`${url}/cancel`, 'POST', { email: true });
  assert.deepEqual([calls.at(-1).method, calls.at(-1).path], ['DELETE', '/subscriptions/sub_1']);
  assert.equal(await siteUp('smith-plumbing'), false);
});

test('pausing from the client page and from subscriptions agree, and unbilled clients stay unbilled', async () => {
  await ok('/platform/subs/clients/demo/suspend', 'POST', {});
  assert.equal(await siteUp('demo'), false);
  await ok('/clients/demo', 'PUT', { status: 'active' });
  assert.equal((await client('demo')).status, 'internal'); assert.equal(await siteUp('demo'), true);
  await ok('/clients/beta1', 'PUT', { status: 'suspended' });
  assert.equal((await client('beta1')).status, 'suspended');
  await ok('/platform/subs/clients/beta1/resume', 'POST', {});
  assert.equal((await client('beta1')).status, 'internal');
});

test('deleting a cancelled client removes its subscription record', async () => {
  await ok('/clients/smith-plumbing', 'DELETE');
  assert.equal(await client('smith-plumbing'), undefined);
});

test('a client whose sites do not open gets no welcome email, and the page says which site', async () => {
  down.add('us4-site-fun-oak-streete.us4atx.com');
  const before = mails.length;
  const r = await ok('/platform/subs/clients', 'POST', { name: 'Oak Street', planId: 'standard', contactEmail: 'o@oak.test' });
  assert.equal(r.hosting.state, 'error'); assert.match(r.hosting.message, /The Employee site/);
  assert.equal(r.email.sent, false); assert.ok(r.credentials.password); assert.equal(mails.length, before);
  process.env.FI_WILDCARD_HOSTING = '';
  assert.equal((await ok('/clients/oak-street/hosting')).state, 'manual');
  assert.equal((await ok('/clients/demo/hosting')).state, 'live');
  down.clear();
  assert.equal((await ok('/clients/oak-street/hosting')).state, 'live');
});
