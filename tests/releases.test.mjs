// Rolling a release out to the client sites from the Releases page. The sites answer from what is saved, as on the server.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fi-rel-'));
Object.assign(process.env, { FI_DEV_STORE: path.join(dir, 'data.json'), FI_RELEASES_DIR: path.join(dir, 'releases'), FI_SECRET: 'test' });
const release = (id) => { fs.mkdirSync(path.join(dir, 'releases', id), { recursive: true }); fs.writeFileSync(path.join(dir, 'releases', id, 'release.json'), JSON.stringify({ version: id, createdAt: new Date().toISOString() })); };
let broken = false;
globalThis.fetch = async (url) => {
  if (broken) return new Response('', { status: 502 });
  const at = await resolveSiteHost(new URL(url).hostname);
  return new Response(`window.FI_CONFIG = ${JSON.stringify({ version: at?.version })};\n`);
};
const { handle, resolveSiteHost } = await import('../apps/backend/api/core.mjs');
test.after(() => fs.rmSync(dir, { recursive: true, force: true }));

let token = '';
async function ok(p, method = 'GET', body) {
  const r = await handle(new Request(`http://x/api${p}`, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body && JSON.stringify(body) }));
  const d = await r.json(); assert.equal(r.status, 200, JSON.stringify(d)); return d;
}

test('a rollout moves every site, and puts a site back when its check fails', async () => {
  release('1.0.0');
  token = (await ok('/auth/login', 'POST', { email: 'admin@funintended.app', password: 'changeme' })).token;
  const before = await ok('/platform/releases');
  assert.ok(before.sites.length >= 4 && before.sites.every((s) => s.version === '1.0.0'));
  release('1.0.1');
  let r = await ok('/platform/releases/rollout', 'POST', {});
  assert.equal(r.rollout.target, '1.0.1');
  broken = true;
  r = await ok('/platform/releases/next', 'POST', {});
  assert.equal(r.rollout.status, 'paused');
  assert.ok(r.sites.every((s) => s.version === '1.0.0'));
  assert.equal((await ok('/platform/releases')).sites.filter((s) => s.version !== '1.0.0').length, 0);
  broken = false;
  await ok('/platform/releases/resume', 'POST', {});
  for (let i = 0; i < before.sites.length; i++) r = await ok('/platform/releases/next', 'POST', {});
  assert.equal(r.rollout.status, 'done');
  assert.ok(r.sites.every((s) => s.version === '1.0.1'));
});
