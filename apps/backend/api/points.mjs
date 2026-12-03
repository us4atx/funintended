// Points money flow for one client: the company points bank, managers' points to give, everyone's personal
// points, and the transaction ledger that explains every balance.
//
//   client.bank.balance   points the company has bought and not yet handed out
//   user.allowance        points a manager (or admin) has left to give to others
//   user.points           a person's own points to spend in the Company Store
//   doc.ledger            one entry per change to any of the three, never edited or removed
//
// Rules: points are never taken back from someone once awarded. They only leave a person's balance when they
// spend them, or return to the company bank when the person is deleted from the system.
// Every function here changes `doc` in memory; the caller saves it.
import crypto from 'node:crypto';

export const LOW_BANK = 2000; // the dashboard turns red below this
export const STORE_RETURN = 0.85; // share of Company Store spending that goes back into the company bank

export class PointsError extends Error { constructor(msg, status = 400) { super(msg); this.status = status; } }
const uid = (p = '') => p + crypto.randomBytes(6).toString('hex');
const now = () => new Date().toISOString();
const findUser = (doc, id) => doc.users.find((u) => u.id === id);
const nameOf = (doc, id) => findUser(doc, id)?.name || '';
const int = (n) => Math.max(0, Math.round(Number(n) || 0));

export const DEFAULT_REWARDS = { training: 20, game: 20, gameMinScore: 100, mentorship: 10, announce: true };

// Adds the bank, rewards and ledger to a client that predates them. Opening entries make sure each existing
// balance is explained by the ledger. Returns true when something changed.
export function ensurePoints(doc) {
  let changed = false;
  const cl = doc.client;
  if (!cl.bank) {
    // Existing clients start with an empty bank and no automatic purchase until the admin sets one up.
    // The demo client starts stocked so it can be shown off straight away.
    const demo = cl.plan === 'demo';
    cl.bank = { balance: demo ? 10000 : 0, monthlyPoints: demo ? 10000 : 0, lastMonthly: monthKey(), lowThreshold: LOW_BANK };
    if (demo) for (const u of doc.users) if (u.role === 'manager' && !u.allowance) u.allowance = 1000;
    changed = true;
  }
  if (!cl.rewards) { cl.rewards = { ...DEFAULT_REWARDS }; changed = true; }
  if (cl.adminLimit == null) { cl.adminLimit = 1; changed = true; }
  if (cl.marketplaceUrl == null) { cl.marketplaceUrl = ''; changed = true; }
  if (!doc.ledger) {
    doc.ledger = [];
    const at = cl.createdAt || now();
    for (const u of doc.users) {
      if (u.allowance == null) u.allowance = 0;
      if (u.points) doc.ledger.push({ id: uid('t-'), at, account: 'personal', userId: u.id, userName: u.name, amount: u.points, kind: 'opening', note: 'Balance before transaction history started', balanceAfter: u.points });
      if (u.allowance) doc.ledger.push({ id: uid('t-'), at, account: 'allowance', userId: u.id, userName: u.name, amount: u.allowance, kind: 'opening', note: 'Points to give before transaction history started', balanceAfter: u.allowance });
    }
    if (cl.bank.balance) doc.ledger.push({ id: uid('t-'), at, account: 'bank', amount: cl.bank.balance, kind: 'opening', note: 'Company bank before transaction history started', balanceAfter: cl.bank.balance });
    changed = true;
  }
  for (const u of doc.users) if (u.allowance == null) { u.allowance = 0; changed = true; }
  return changed;
}

export function addLedger(doc, e) {
  const entry = { id: uid('t-'), at: now(), ...e };
  if (entry.userId && !entry.userName) entry.userName = nameOf(doc, entry.userId);
  if (entry.fromId && !entry.fromName) entry.fromName = nameOf(doc, entry.fromId);
  (doc.ledger ||= []).push(entry);
  return entry;
}

// Move points into (+) or out of (-) the company bank.
export function bankMove(doc, amount, e = {}) {
  const bank = doc.client.bank;
  if (amount < 0 && bank.balance + amount < 0) throw new PointsError(`The company points bank only has ${bank.balance.toLocaleString()} points left. Buy more points first.`);
  bank.balance += amount;
  return addLedger(doc, { account: 'bank', amount, ...e, balanceAfter: bank.balance });
}

export const monthKey = (d = new Date()) => d.toISOString().slice(0, 7);

// The automatic purchase on the 1st of each month, applied the first time the client is used in a new month.
// NOTE: no card is charged here yet. Payment processing is not connected; the entry records what should be billed.
export function applyMonthly(doc) {
  const bank = doc.client.bank;
  const key = monthKey();
  if (!bank || bank.lastMonthly === key) return false;
  bank.lastMonthly = key;
  const n = int(bank.monthlyPoints);
  if (n) bankMove(doc, n, { kind: 'monthly-purchase', note: `Automatic monthly purchase for ${key} (card on file)` });
  return true;
}

// Someone gives points to someone else. Admins spend the company bank, managers spend their points to give,
// employees can't give points (their recognition is a shout-out).
export function awardPoints(doc, { fromUserId, toUserId, points, kind = 'recognition', ref, note = '' }) {
  const pts = int(points);
  if (!pts) return 0;
  const from = findUser(doc, fromUserId);
  const to = findUser(doc, toUserId) || (() => { throw new PointsError('Choose who gets the points'); })();
  if (to.active === false) throw new PointsError(`${to.name} is switched off and can't receive points`);
  if (from && from.id === to.id) throw new PointsError("You can't give points to yourself");
  const role = from?.role || 'platform';
  if (role === 'employee') throw new PointsError('Only managers and admins can give points');
  if (role === 'manager') {
    if ((from.allowance || 0) < pts) throw new PointsError(`You have ${(from.allowance || 0).toLocaleString()} points left to give. Ask your admin for more.`);
    from.allowance -= pts;
    addLedger(doc, { account: 'allowance', userId: from.id, amount: -pts, kind: `${kind}-given`, fromId: to.id, note: note || `Gave ${pts} points to ${to.name}`, ref, balanceAfter: from.allowance });
  } else {
    bankMove(doc, -pts, { kind: `${kind}-given`, userId: from?.id, fromId: to.id, note: note || `${from?.name || 'FunIntended'} gave ${pts} points to ${to.name}`, ref });
  }
  to.points = (to.points || 0) + pts;
  addLedger(doc, { account: 'personal', userId: to.id, amount: pts, kind, fromId: from?.id, note: note || `From ${from?.name || 'FunIntended'}`, ref, balanceAfter: to.points });
  return pts;
}

// Completion rewards (training, games, mentorship) come out of the company bank. If the bank is empty the
// reward is skipped rather than failing the person's action. Returns the points paid.
export function payReward(doc, userId, points, kind, note, ref) {
  const pts = int(points);
  const u = findUser(doc, userId);
  if (!pts || !u) return 0;
  if (doc.client.bank.balance < pts) return 0;
  bankMove(doc, -pts, { kind: `${kind}-reward`, userId: u.id, note: `${u.name}: ${note}`, ref });
  u.points = (u.points || 0) + pts;
  addLedger(doc, { account: 'personal', userId: u.id, amount: pts, kind, note, ref, balanceAfter: u.points });
  return pts;
}

// Admin hands a manager more points to give, from the company bank.
export function allocate(doc, adminId, managerId, points) {
  const pts = int(points);
  const m = findUser(doc, managerId) || (() => { throw new PointsError('Person not found', 404); })();
  if (!['manager', 'client_admin'].includes(m.role)) throw new PointsError('Only managers can have points to give. Make this person a manager first.');
  if (!pts) throw new PointsError('Enter how many points');
  bankMove(doc, -pts, { kind: 'allocate', userId: adminId, fromId: m.id, note: `Points to give for ${m.name}` });
  m.allowance = (m.allowance || 0) + pts;
  addLedger(doc, { account: 'allowance', userId: m.id, amount: pts, kind: 'allocate', fromId: adminId, note: 'Points to give, from the company bank', balanceAfter: m.allowance });
  return m.allowance;
}

// Spending in the Company Store: the person pays the full price, 85% returns to the company bank.
export function spendInStore(doc, user, cost, itemName, ref) {
  const c = int(cost);
  if ((user.points || 0) < c) throw new PointsError('Not enough points for this item');
  user.points -= c;
  addLedger(doc, { account: 'personal', userId: user.id, amount: -c, kind: 'store', note: `Used on ${itemName}`, ref, balanceAfter: user.points });
  const back = Math.floor(c * STORE_RETURN);
  if (back) bankMove(doc, back, { kind: 'store-return', userId: user.id, note: `${Math.round(STORE_RETURN * 100)}% of ${user.name}'s ${c}-point Company Store order (${itemName})`, ref });
  return back;
}

// Deleting a person: all of their points (own and to give) go back to the company bank.
export function returnToBank(doc, user) {
  const own = int(user.points), give = int(user.allowance);
  if (own) addLedger(doc, { account: 'personal', userId: user.id, amount: -own, kind: 'employee-removed', note: 'Returned to the company bank when removed from the system', balanceAfter: 0 });
  if (give) addLedger(doc, { account: 'allowance', userId: user.id, amount: -give, kind: 'employee-removed', note: 'Returned to the company bank when removed from the system', balanceAfter: 0 });
  user.points = 0; user.allowance = 0;
  if (own + give) bankMove(doc, own + give, { kind: 'employee-removed', userId: user.id, userName: user.name, note: `${user.name} removed: ${own} personal + ${give} to-give points returned` });
  return own + give;
}
