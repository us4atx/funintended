// Client trials and subscriptions (/api/platform/subs/...), managed from Fun Intended Admin > Subscriptions.
//
// Everything lives in one document, "subscriptions": settings, plans, one record per client, history, emails
// sent and the (encrypted) Stripe keys. A client's record decides whether its two sites are on: trial, active
// and past_due keep them on; expired, suspended and cancelled pause them. Pausing never deletes anything.
// Clients without a record (demo, beta, anything made before this existed) show as "internal": not billed.
//
// Stripe is optional. Its keys are pasted in the admin and stored encrypted with FI_SECRET; they are never sent back.
// Stripe calls POST /api/stripe/webhook. sweep() runs hourly from vps/server.mjs: it ends trials and sends reminders.
import crypto from 'node:crypto';
import { getDoc, setDoc } from './store.mjs';
import { sendMail, buttonEmail, mailConfigured } from './mail.mjs';

const KEY = 'subscriptions';
const ON = ['internal', 'trial', 'active', 'past_due']; // the client's sites work in these states
const DAY = 864e5;
const now = () => new Date().toISOString();
const uid = (p) => p + crypto.randomBytes(6).toString('hex');
const fail = (status, msg) => { throw Object.assign(new Error(msg), { status }); };
const text = (v, max = 200) => String(v ?? '').trim().slice(0, max);
const isEmail = (v) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);
const longDate = (d) => (d ? new Date(d).toLocaleDateString('en-US', { timeZone: 'America/Chicago', month: 'long', day: 'numeric', year: 'numeric' }) : '');

const blank = () => ({
  settings: { trialDays: 14, notifyEmail: '', replyTo: '' },
  plans: [{ id: 'standard', name: 'Standard', priceMonth: null, priceYear: null, stripePriceMonth: '', stripePriceYear: '', active: true }],
  clients: {}, events: [], emails: [], secrets: {}, stripeEvents: [],
});

// One change at a time: the admin, the hourly sweep and Stripe all edit the same document.
let queue = Promise.resolve();
function change(fn) {
  const run = queue.then(async () => {
    const s = { ...blank(), ...((await getDoc(KEY)) || {}) };
    try { return await fn(s); } finally { await setDoc(KEY, s); } // keep the log of what did happen, even if a later step failed
  });
  queue = run.catch(() => {});
  return run;
}
const read = async () => ({ ...blank(), ...((await getDoc(KEY)) || {}) });

const log = (s, clientId, message, who = 'system') => { s.events = [{ id: uid('ev-'), at: now(), clientId, message, who }, ...s.events].slice(0, 1000); };

// ---------- secrets ----------
const cipherKey = () => crypto.createHash('sha256').update(`stripe:${process.env.FI_SECRET || 'dev-secret-change-me'}`).digest();
function seal(v) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', cipherKey(), iv);
  const body = Buffer.concat([c.update(v, 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString('base64');
}
function unseal(v) {
  if (!v) return null;
  const b = Buffer.from(v, 'base64');
  try {
    const d = crypto.createDecipheriv('aes-256-gcm', cipherKey(), b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8');
  } catch { return null; } // FI_SECRET changed: the key has to be pasted again
}
const stripeState = (s) => {
  const k = unseal(s.secrets.stripe);
  return { secret: !!k, webhook: !!unseal(s.secrets.webhook), mode: k ? (/_live_/.test(k) ? 'live' : 'test') : null };
};

// ---------- email ----------
async function mail(s, cl, kind, to, subject, parts) {
  const r = to ? await sendMail({ to, subject, replyTo: s.settings.replyTo || undefined, ...buttonEmail(parts) }) : { sent: false, reason: 'No contact email' };
  s.emails = [{ id: uid('em-'), at: now(), clientId: cl?.id || null, kind, to: to || '', subject, status: r.sent ? 'sent' : 'failed', error: r.sent ? '' : r.reason }, ...s.emails].slice(0, 500);
  return r;
}
const tellUs = (s, subject, line) => (s.settings.notifyEmail
  ? mail(s, null, 'alert', s.settings.notifyEmail, subject, { heading: subject, lines: [line], button: 'Open Subscriptions', url: `${adminUrl()}/#/fi_subs_clients` }) : null);
const adminUrl = () => (process.env.FI_ADMIN_URL || 'https://us4-app-fun.us4atx.com').replace(/\/+$/, '');

function notice(kind, cl, sub, extra = {}) {
  const hi = `Hi ${(sub.contact?.name || '').split(' ')[0] || 'there'},`;
  const site = cl.sites?.adminUrl || cl.sites?.employeeUrl || adminUrl();
  const reply = 'Questions? Just reply to this email.';
  return {
    trial_soon: [`Your Fun Intended trial ends ${longDate(sub.trialEndsAt)}`, { heading: 'Your trial ends soon', lines: [hi, `The free trial for ${cl.name} ends on ${longDate(sub.trialEndsAt)}. Reply to this email and we will set up your subscription so there is no break. Everything you have entered stays where it is.`], button: 'Open your site', url: site }],
    trial_ended: ['Your Fun Intended trial has ended', { heading: 'Your trial has ended', lines: [hi, `The free trial for ${cl.name} has ended, so your sites are paused. Nothing is deleted: when you subscribe, everything comes back as you left it.`, 'Reply to this email and we will turn it back on.'], button: 'Your site', url: site }],
    payment_link: ['Subscribe to Fun Intended', { heading: 'Ready when you are', lines: [hi, `Here is the secure Stripe page to start the subscription for ${cl.name}. The link works for 24 hours. Everything you have set up carries straight over.`, reply], button: 'Subscribe', url: extra.url }],
    active: [`${cl.name} is live on Fun Intended`, { heading: 'Your subscription is live', lines: [hi, `Thank you! ${cl.name} is now a live Fun Intended subscription. Your people, points and settings are all where you left them.`, reply], button: 'Open your site', url: site }],
    suspended: ['Your Fun Intended sites are paused', { heading: 'Your sites are paused', lines: [hi, `The Fun Intended sites for ${cl.name} are paused. Your data is kept. Reply to this email to turn them back on.`], button: 'Your site', url: site }],
    cancelled: ['Your Fun Intended subscription is cancelled', { heading: 'Subscription cancelled', lines: [hi, `The Fun Intended subscription for ${cl.name} is cancelled and the sites are off. Your data is kept; reply to this email if you want it back or exported.`], button: 'Your site', url: site }],
    payment_failed: ['Payment problem for Fun Intended', { heading: 'We could not take the payment', lines: [hi, `Stripe could not take the latest payment for ${cl.name}. Your sites keep working while Stripe tries again. Please update the card from the link in Stripe's email, or reply to this one.`], button: 'Open your site', url: site }],
  }[kind];
}
const notify = (s, kind, cl, sub, extra) => { const [subject, parts] = notice(kind, cl, sub, extra); return mail(s, cl, kind, sub.contact?.email, subject, parts); };

// ---------- Stripe ----------
async function stripe(s, path, params, method = 'POST') {
  const key = unseal(s.secrets.stripe) || fail(400, 'Stripe is not set up yet. Add the secret key under Subscriptions > Stripe and plans.');
  const base = process.env.FI_STRIPE_API || 'https://api.stripe.com/v1';
  let r;
  try {
    r = await fetch(base + path, { method, headers: { authorization: `Bearer ${key}`, 'content-type': 'application/x-www-form-urlencoded' },
      body: params ? new URLSearchParams(params).toString() : undefined, signal: AbortSignal.timeout(20000) });
  } catch { fail(502, 'Could not reach Stripe'); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) fail(400, `Stripe said: ${d.error?.message || r.status}`);
  return d;
}
async function checkout(s, cl, sub, plan, period) {
  const price = period === 'year' ? plan.stripePriceYear : plan.stripePriceMonth;
  if (!price) fail(400, `The ${plan.name} plan has no Stripe ${period === 'year' ? 'yearly' : 'monthly'} price yet (Subscriptions > Stripe and plans).`);
  const back = cl.sites?.adminUrl || adminUrl();
  const p = { mode: 'subscription', 'line_items[0][price]': price, 'line_items[0][quantity]': '1', client_reference_id: cl.id,
    'metadata[client_id]': cl.id, 'subscription_data[metadata][client_id]': cl.id, success_url: back, cancel_url: back, allow_promotion_codes: 'true' };
  if (sub.stripe?.customerId) p.customer = sub.stripe.customerId; else if (sub.contact?.email) p.customer_email = sub.contact.email;
  return (await stripe(s, '/checkout/sessions', p)).url;
}

// ---------- state changes ----------
// Sets a client's subscription state and turns its two sites on or off to match.
async function setStatus(s, sub, status, who, note, h) {
  const t = now();
  sub.status = status; sub.updatedAt = t;
  if (status === 'active') { sub.convertedAt ||= t; sub.suspendedAt = sub.cancelledAt = null; }
  if (status === 'trial') sub.suspendedAt = sub.cancelledAt = null;
  if (status === 'suspended') sub.suspendedAt = t;
  if (status === 'cancelled') sub.cancelledAt = t;
  const label = { internal: 'Not billed', trial: 'On a trial', active: 'Live', past_due: 'Payment problem', suspended: 'Paused', cancelled: 'Cancelled', expired: 'Trial ended' }[status];
  await h.setClientStatus(sub.clientId, ON.includes(status) ? 'active' : 'suspended', who);
  log(s, sub.clientId, `${label}${note ? `: ${note}` : ''}`, who);
}
const record = (s, cl, admin) => (s.clients[cl.id] ||= {
  clientId: cl.id, status: 'internal', planId: null, period: null, trialStartedAt: null, trialEndsAt: null, convertedAt: null,
  contact: { name: admin?.name || '', email: admin?.email || '', phone: '' }, notes: '', stripe: {}, reminded: [], createdAt: now(),
});
// What a client goes back to when it is turned on again (null = its trial is used up).
const resumeTo = (sub) => (sub.convertedAt ? 'active' : !sub.trialEndsAt ? 'internal' : new Date(sub.trialEndsAt) > new Date() ? 'trial' : null);

// The Clients page can also pause or reactivate a client; keep the subscription in step with it.
export function clientStatusChanged(clientId, status, who) {
  return change(async (s) => {
    const sub = s.clients[clientId];
    if (!sub || ON.includes(sub.status) === (status === 'active')) return;
    const to = status === 'active' ? resumeTo(sub) || 'active' : 'suspended';
    sub.status = to; sub.updatedAt = now();
    if (to === 'suspended') sub.suspendedAt = now(); else sub.suspendedAt = sub.cancelledAt = null;
    if (to === 'active') sub.convertedAt ||= now();
    log(s, clientId, to === 'suspended' ? 'Paused from the client page' : 'Turned back on from the client page', who);
  });
}
export async function canDeleteClient(clientId) {
  const sub = (await read()).clients[clientId];
  if (sub?.stripe?.subscriptionId && sub.status !== 'cancelled') fail(409, 'This client has a Stripe subscription. Cancel it under Subscriptions first, so they are not charged again.');
}
export const clientDeleted = (clientId, name, who) => change(async (s) => { delete s.clients[clientId]; log(s, null, `Client ${name || clientId} deleted`, who); });

// ---------- hourly: end trials, send reminders ----------
export function sweep(h) {
  return change(async (s) => {
    let ended = 0, reminded = 0;
    for (const sub of Object.values(s.clients)) {
      if (sub.status !== 'trial' || !sub.trialEndsAt) continue;
      const left = new Date(sub.trialEndsAt) - Date.now();
      if (left > 3 * DAY) continue;
      const doc = await getDoc(`client/${sub.clientId}`);
      if (!doc) continue;
      if (left <= 0) {
        await setStatus(s, sub, 'expired', 'system', 'sites paused, data kept', h);
        await notify(s, 'trial_ended', doc.client, sub); ended++;
        await tellUs(s, `Trial ended: ${doc.client.name}`, `The trial for ${doc.client.name} ran out and its sites are paused.`);
      } else if (!sub.reminded.includes('soon')) {
        sub.reminded.push('soon'); await notify(s, 'trial_soon', doc.client, sub); reminded++;
      }
    }
    return { ended, reminded };
  });
}

// ---------- Stripe webhook (public; checked by signature) ----------
export async function stripeWebhook(raw, signature, h) {
  const secret = unseal((await read()).secrets.webhook) || fail(503, 'No webhook secret saved');
  const parts = String(signature || '').split(',').map((x) => x.trim());
  const ts = parts.find((x) => x.startsWith('t='))?.slice(2);
  const mac = crypto.createHmac('sha256', secret).update(`${ts}.${raw}`).digest();
  const good = parts.filter((x) => x.startsWith('v1=')).some((x) => { const b = Buffer.from(x.slice(3), 'hex'); return b.length === mac.length && crypto.timingSafeEqual(b, mac); });
  if (!ts || !good || Math.abs(Date.now() / 1000 - Number(ts)) > 600) fail(400, 'Bad signature');
  const ev = JSON.parse(raw), o = ev.data?.object || {};
  return change(async (s) => {
    if (s.stripeEvents.includes(ev.id)) return { ok: true, repeat: true };
    const sub = s.clients[o.client_reference_id || o.metadata?.client_id] || Object.values(s.clients).find((x) => o.customer && x.stripe?.customerId === o.customer);
    const doc = sub && await getDoc(`client/${sub.clientId}`);
    if (!doc) return { ok: true, ignored: ev.type };
    const cl = doc.client;
    // Events about an older subscription of the same customer must not touch the current one.
    const current = !sub.stripe.subscriptionId || sub.stripe.subscriptionId === o.id;
    if (ev.type === 'checkout.session.completed') {
      sub.stripe = { ...sub.stripe, customerId: o.customer, subscriptionId: o.subscription, status: 'active' };
      if (sub.pending) { sub.planId = sub.pending.planId; sub.period = sub.pending.period; delete sub.pending; await h.setClientPlan(cl.id, s.plans.find((x) => x.id === sub.planId)?.name); }
      if (sub.status !== 'active') {
        await setStatus(s, sub, 'active', 'Stripe', 'paid through Stripe', h);
        await notify(s, 'active', cl, sub);
        await tellUs(s, `Paid: ${cl.name} subscribed`, `${cl.name} started a subscription through Stripe.`);
      }
    } else if (['customer.subscription.created', 'customer.subscription.updated'].includes(ev.type) && current) {
      const end = o.current_period_end || o.items?.data?.[0]?.current_period_end;
      sub.stripe = { ...sub.stripe, customerId: o.customer, subscriptionId: o.id, status: o.status, periodEnd: end ? new Date(end * 1000).toISOString() : null };
      const want = { active: 'active', trialing: 'active', past_due: 'past_due', unpaid: 'suspended' }[o.status];
      // A client we paused or cancelled by hand stays that way until someone turns it back on.
      if (want && want !== sub.status && !['cancelled', 'suspended'].includes(sub.status)) await setStatus(s, sub, want, 'Stripe', `Stripe says ${o.status}`, h);
    } else if (ev.type === 'customer.subscription.deleted' && current) {
      sub.stripe = { ...sub.stripe, status: 'canceled', subscriptionId: null };
      if (sub.status !== 'cancelled') {
        await setStatus(s, sub, 'cancelled', 'Stripe', 'the subscription ended in Stripe', h);
        await tellUs(s, `Cancelled: ${cl.name}`, `The Stripe subscription for ${cl.name} ended. Their sites are paused and their data is kept.`);
      }
    } else if (ev.type === 'invoice.payment_failed') {
      if (sub.status === 'active') await setStatus(s, sub, 'past_due', 'Stripe', 'a payment failed', h);
      await notify(s, 'payment_failed', cl, sub);
      await tellUs(s, `Payment failed: ${cl.name}`, `Stripe could not take a payment from ${cl.name}.`);
    }
    s.stripeEvents = [ev.id, ...s.stripeEvents].slice(0, 200);
    return { ok: true };
  });
}

// ---------- /api/platform/subs/... ----------
// h: { p, who, createClient, setClientStatus, setClientPlan, inviteAdmin, hostingStatus }
export async function subsRoutes({ method, body }, [section, id, action], h) {
  if (method === 'GET' && !section) return overview(await read(), h);
  if (section === 'settings' && method === 'PUT') return change(async (s) => {
    const days = Math.round(Number(body.trialDays));
    if (!(days >= 1 && days <= 365)) fail(400, 'Trial length must be between 1 and 365 days');
    for (const k of ['notifyEmail', 'replyTo']) if (body[k] && !isEmail(text(body[k]))) fail(400, 'That email address does not look right');
    s.settings = { trialDays: days, notifyEmail: text(body.notifyEmail), replyTo: text(body.replyTo) };
    log(s, null, 'Settings changed', h.who);
    return s.settings;
  });
  if (section === 'plans' && ['POST', 'PUT'].includes(method)) return change(async (s) => savePlan(s, id, body, h.who));
  if (section === 'stripe' && method === 'POST') {
    if (id === 'test') { const d = await stripe(await read(), '/balance', undefined, 'GET'); return { ok: true, mode: d.livemode ? 'live' : 'test' }; }
    return change(async (s) => {
      const secret = text(body.secret, 300), webhook = text(body.webhook, 300);
      if (!secret && !webhook) fail(400, 'Paste a key first');
      if (secret && !/^(sk|rk)_(test|live)_\w+$/.test(secret)) fail(400, 'A Stripe secret key starts with sk_test_ or sk_live_');
      if (webhook && !/^whsec_/.test(webhook)) fail(400, 'A webhook signing secret starts with whsec_');
      if (secret) s.secrets.stripe = seal(secret);
      if (webhook) s.secrets.webhook = seal(webhook);
      log(s, null, `Stripe ${secret ? 'key' : 'webhook secret'} saved`, h.who);
      return stripeState(s);
    });
  }
  if (section === 'clients' && method === 'POST' && !id) return change((s) => addClient(s, body, h));
  if (section === 'clients' && id && ['POST', 'PUT'].includes(method)) return change((s) => clientAction(s, id, method === 'PUT' ? 'edit' : action, body, h));
  fail(404, 'Unknown subscriptions endpoint');
}

function overview(s, h) {
  return h.loadClients().then((docs) => ({
    settings: s.settings, plans: s.plans, stripe: stripeState(s), mailEnabled: mailConfigured(), autoHosting: h.autoHosting,
    clients: docs.map(({ client: cl, users }) => {
      const admin = users.find((u) => u.role === 'client_admin');
      const sub = s.clients[cl.id] || { clientId: cl.id, status: 'internal', contact: { name: admin?.name || '', email: admin?.email || '', phone: '' }, stripe: {}, notes: '' };
      const status = sub.status === 'internal' && cl.status !== 'active' ? 'suspended' : sub.status;
      return { ...sub, status, id: cl.id, name: cl.name, plan: cl.plan, siteStatus: cl.status, sites: cl.sites, users: users.length, createdAt: cl.createdAt };
    }).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))),
    events: s.events.slice(0, 300), emails: s.emails.slice(0, 200),
  }));
}

function savePlan(s, id, body, who) {
  const money = (v) => { if (v === '' || v == null) return null; const n = Number(v); if (!(n >= 0)) fail(400, 'Prices must be numbers'); return Math.round(n * 100) / 100; };
  const plan = { name: text(body.name, 60) || fail(400, 'Give the plan a name'), priceMonth: money(body.priceMonth), priceYear: money(body.priceYear),
    stripePriceMonth: text(body.stripePriceMonth), stripePriceYear: text(body.stripePriceYear), active: body.active !== false };
  for (const x of [plan.stripePriceMonth, plan.stripePriceYear]) if (x && !/^price_\w+$/.test(x)) fail(400, 'Stripe price ids start with price_');
  if (id) Object.assign(s.plans.find((x) => x.id === id) || fail(404, 'Plan not found'), plan);
  else s.plans.push({ id: uid('pl-'), ...plan });
  log(s, null, `Plan ${plan.name} ${id ? 'changed' : 'added'}`, who);
  return s.plans;
}

async function addClient(s, body, h) {
  const name = text(body.name, 120) || fail(400, 'Business name is required');
  const email = text(body.contactEmail).toLowerCase();
  if (!isEmail(email)) fail(400, 'Enter the contact email; it becomes their admin sign-in');
  const plan = s.plans.find((x) => x.id === body.planId) || fail(400, 'Pick a plan');
  const days = Math.round(Number(body.trialDays) || s.settings.trialDays);
  if (!body.live && !(days >= 1 && days <= 365)) fail(400, 'Trial length must be between 1 and 365 days');
  const r = await h.createClient({ name, id: body.id, plan: plan.name, features: body.features, adminName: text(body.contactName, 120) || undefined, adminEmail: email, seedDemo: !!body.seedDemo });
  const cl = r.client, sub = record(s, cl);
  Object.assign(sub, { planId: plan.id, contact: { name: text(body.contactName, 120), email, phone: text(body.contactPhone, 40) }, notes: text(body.notes, 2000) });
  if (body.live) { sub.status = 'active'; sub.convertedAt = now(); }
  else { sub.status = 'trial'; sub.trialStartedAt = now(); sub.trialEndsAt = new Date(Date.now() + days * DAY).toISOString(); }
  log(s, cl.id, body.live ? 'Added as a live subscription' : `Added on a ${days}-day trial`, h.who);
  // Only email the addresses once the sites are being set up; otherwise the links in it would not open yet.
  let emailed = { sent: false, reason: 'Not sent: their sites still need to be set up. Send the welcome email once they open.' };
  if (['queued', 'live'].includes(r.hosting?.state)) emailed = await welcome(s, cl, sub, h);
  return { client: cl, status: sub.status, trialEndsAt: sub.trialEndsAt, hosting: r.hosting, email: emailed, credentials: emailed.sent ? { email } : r.credentials };
}

async function welcome(s, cl, sub, h, to) {
  if (!mailConfigured()) return { sent: false, reason: 'Email sending is not set up on the backend yet' };
  const inv = await h.inviteAdmin(cl.id); // a one-time link where the client's admin picks a password
  const r = await mail(s, cl, 'welcome', to || inv.email, `Welcome to Fun Intended, ${cl.name}`, {
    heading: `${cl.name} is ready on Fun Intended`, button: 'Choose my password', url: inv.url,
    lines: [`Hi ${(sub.contact?.name || inv.name || '').split(' ')[0] || 'there'},`, `Your Management site, for owners and managers: ${cl.sites.adminUrl}`, `Your Employee site, for everyone: ${cl.sites.employeeUrl}`,
      `Sign in to both with ${inv.email}. Use the button to choose your password; it works for 7 days.`,
      ...(sub.status === 'trial' ? [`Your free trial runs until ${longDate(sub.trialEndsAt)}. Everything you enter stays yours when you subscribe.`] : []), 'Questions? Just reply to this email.'],
  });
  log(s, cl.id, r.sent ? `Welcome email sent to ${to || inv.email}` : `Welcome email failed: ${r.reason}`, h.who);
  return r;
}

async function clientAction(s, id, action, body, h) {
  const doc = (await getDoc(`client/${id}`)) || fail(404, 'Client not found');
  const cl = doc.client, sub = record(s, cl, doc.users.find((u) => u.role === 'client_admin'));
  const note = text(body.note), who = h.who;
  const done = (extra = {}) => ({ ok: true, status: sub.status, ...extra });

  if (action === 'edit') {
    const email = text(body.contactEmail).toLowerCase();
    if (email && !isEmail(email)) fail(400, 'That email address does not look right');
    sub.contact = { name: text(body.contactName, 120), email, phone: text(body.contactPhone, 40) };
    sub.notes = text(body.notes, 2000);
    log(s, id, 'Contact details changed', who);
    return done();
  }
  if (action === 'extend') { // also starts a trial for a client that has none
    const days = Math.round(Number(body.days));
    if (!(days >= 1 && days <= 365)) fail(400, 'Add between 1 and 365 days');
    if (sub.convertedAt || sub.stripe.subscriptionId) fail(400, 'This client already has a subscription');
    const from = Math.max(Date.now(), sub.trialEndsAt ? +new Date(sub.trialEndsAt) : 0);
    sub.trialStartedAt ||= now(); sub.trialEndsAt = new Date(from + days * DAY).toISOString(); sub.reminded = [];
    await setStatus(s, sub, 'trial', who, `trial runs to ${longDate(sub.trialEndsAt)}`, h);
    return done({ trialEndsAt: sub.trialEndsAt });
  }
  if (action === 'activate' || action === 'payment-link') {
    const plan = s.plans.find((x) => x.id === body.planId) || fail(400, 'Pick a plan');
    const period = body.period === 'year' ? 'year' : 'month';
    if (action === 'payment-link') {
      if (sub.stripe.subscriptionId) fail(400, 'This client already pays through Stripe');
      const url = await checkout(s, cl, sub, plan, period);
      sub.pending = { planId: plan.id, period }; // takes effect when Stripe says it is paid
      const m = body.email ? await notify(s, 'payment_link', cl, sub, { url }) : null;
      log(s, id, `Stripe payment link made${m?.sent ? ` and emailed to ${sub.contact.email}` : ''}`, who);
      return done({ url, email: m });
    }
    sub.planId = plan.id; sub.period = period;
    await h.setClientPlan(id, plan.name);
    await setStatus(s, sub, 'active', who, note || 'marked live by hand', h);
    return done({ email: body.email ? await notify(s, 'active', cl, sub) : null });
  }
  if (action === 'suspend') {
    await setStatus(s, sub, 'suspended', who, note, h);
    return done({ email: body.email ? await notify(s, 'suspended', cl, sub) : null });
  }
  if (action === 'resume') {
    const to = resumeTo(sub) || fail(400, 'Their trial is over. Extend it, or convert them to a subscription.');
    await setStatus(s, sub, to, who, note || 'turned back on', h);
    return done();
  }
  if (action === 'cancel') {
    if (sub.stripe.subscriptionId) { // stop the charges first; if Stripe refuses, nothing else changes
      await stripe(s, `/subscriptions/${encodeURIComponent(sub.stripe.subscriptionId)}`, undefined, 'DELETE');
      sub.stripe = { ...sub.stripe, subscriptionId: null, status: 'canceled' };
      log(s, id, 'Stripe subscription cancelled', who);
    }
    await setStatus(s, sub, 'cancelled', who, note, h);
    return done({ email: body.email ? await notify(s, 'cancelled', cl, sub) : null });
  }
  if (action === 'welcome') {
    if (cl.status !== 'active') fail(400, 'Their sites are paused. Turn them back on first.');
    const to = text(body.to).toLowerCase();
    if (to && !isEmail(to)) fail(400, 'That email address does not look right');
    return done({ email: await welcome(s, cl, sub, h, to) });
  }
  fail(404, 'Unknown action');
}
