// Client hosting on our own server (us4-fun-tools, sites under us4atx.com).
//
// Every client gets two sites:
//   https://us4-site-fun-<clientId>m.us4atx.com   Management site
//   https://us4-site-fun-<clientId>e.us4atx.com   Employee site
//
// Nothing is set up per client: a wildcard DNS record and certificate at Cloudflare and one wildcard Caddy block send
// every such address to vps/server.mjs, which serves it as soon as the client is on the list (vps/README.md has the
// one-time steps). The backend only checks that a new client's two sites really open.
//
// Settings (all optional, defaults match the live server):
//   FI_WILDCARD_HOSTING 1 once the wildcard above is in place; until then new clients show "needs doing by hand"
//   FI_HOSTING_DOMAIN   us4atx.com
//   FI_SITE_PREFIX      us4-site-fun-
//   FI_BACKEND_HOST     us4-app-funbackend.us4atx.com
//   FI_VPS_IP           135.126.225.140  (only shown on the Hosting page)

const env = (k, d) => process.env[k] || d;
export const hostingSettings = () => ({
  domain: env('FI_HOSTING_DOMAIN', 'us4atx.com').toLowerCase(),
  prefix: env('FI_SITE_PREFIX', 'us4-site-fun-').toLowerCase(),
  backendHost: env('FI_BACKEND_HOST', 'us4-app-funbackend.us4atx.com').toLowerCase(),
  vpsIp: env('FI_VPS_IP', '135.126.225.140'),
  wildcard: env('FI_WILDCARD_HOSTING', '') === '1',
});

export const apiBase = () => `https://${hostingSettings().backendHost}/api`;

// The standard addresses for a client's two sites.
export function defaultSites(clientId) {
  const { prefix, domain } = hostingSettings();
  return {
    adminUrl: `https://${prefix}${clientId}m.${domain}`,
    employeeUrl: `https://${prefix}${clientId}e.${domain}`,
  };
}

const hostOf = (u) => { try { return new URL(u).hostname.toLowerCase(); } catch { return ''; } };

// A hostname the wildcard covers: one label under our domain, starting with the prefix.
export function isManagedHost(host) {
  const { prefix, domain } = hostingSettings();
  if (!host || host.length > 253 || !host.endsWith(`.${domain}`)) return false;
  const label = host.slice(0, -(domain.length + 1));
  return label.startsWith(prefix) && /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label);
}

// The sites to host for a client: its saved URLs when they are managed hosts, otherwise the standard ones.
export function sitesToHost(client) {
  const std = defaultSites(client.id);
  const pick = (u, d) => (isManagedHost(hostOf(u)) ? `https://${hostOf(u)}` : d);
  return { adminUrl: pick(client.sites?.adminUrl, std.adminUrl), employeeUrl: pick(client.sites?.employeeUrl, std.employeeUrl) };
}

// Old Netlify addresses of the first two clients, now served from the VPS.
const LEGACY = {
  'fidemoadmin.netlify.app': 'us4-site-fun-demo1m.us4atx.com',
  'fidemoemployee.netlify.app': 'us4-site-fun-demo1e.us4atx.com',
  'fibetaadmin1.netlify.app': 'us4-site-fun-beta1m.us4atx.com',
  'fiemployeebeta1.netlify.app': 'us4-site-fun-beta1e.us4atx.com',
};
// Rewrites a client's old Netlify site URLs in place. Returns true when something changed.
export function migrateLegacySites(client) {
  let changed = false;
  for (const k of ['adminUrl', 'employeeUrl']) {
    const h = hostOf(client.sites?.[k]);
    if (LEGACY[h]) { client.sites[k] = `https://${LEGACY[h]}`; changed = true; }
    else if (h.endsWith('.netlify.app')) { client.sites[k] = defaultSites(client.id)[k]; changed = true; }
  }
  return changed;
}

export async function hostingInfo() {
  const s = hostingSettings();
  return { provider: 'vps', server: s.vpsIp, domain: s.domain, backendHost: s.backendHost, siteHostPattern: `${s.prefix}<client-id>m / e.${s.domain}`, autoProvisioning: s.wildcard };
}

// Does this address open over HTTPS, and as this client's site?
async function opens(url, clientId, app) {
  try {
    const r = await fetch(`${url}/config.js`, { signal: AbortSignal.timeout(6000), redirect: 'manual' });
    if (!r.ok) return false;
    const c = JSON.parse((await r.text()).match(/FI_CONFIG = (\{.*\})/)[1]);
    return c.clientId === clientId && c.site === app;
  } catch { return false; }
}

// The state of a client's two sites: live, error (with which one does not open), or manual (not open, and no wildcard yet).
export async function hostingStatus(client) {
  const { adminUrl, employeeUrl } = sitesToHost(client);
  const [m, e] = await Promise.all([opens(adminUrl, client.id, 'client-admin'), opens(employeeUrl, client.id, 'client-employee')]);
  if (m && e) return { state: 'live', message: 'Both sites open.' };
  if (!hostingSettings().wildcard) return { state: 'manual', message: 'Automatic web addresses are not turned on for this server yet, so the two sites must be added by hand (see Hosting).' };
  return { state: 'error', message: `The ${[!m && 'Management', !e && 'Employee'].filter(Boolean).join(' and ')} site did not open just now. Try "Set up hosting" again in a minute.` };
}

// Give a client its two addresses. Returns { sites, hosting }.
export async function provisionHosting(client) {
  return { sites: sitesToHost(client), hosting: { ...(await hostingStatus(client)), requestedAt: new Date().toISOString() } };
}
