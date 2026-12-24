# VPS deploy files

Used on us4-fun-tools (135.126.225.140), which serves the FunIntended sites under us4atx.com.

- `server.mjs` – Node server for the API and static sites.
- `make-sites.sh` – builds `sites/<host>/` from an `app/` folder (apps/*/public + shared) with each site's `config.js`
  for the original five sites. Sites of clients created later are served straight from `app/` (no rebuild needed).

## Automatic addresses for new clients (one time)

1. Cloudflare, us4atx.com: DNS record `*` A `135.126.225.140`, proxied. Names with their own record are not affected;
   any other us4atx.com name then reaches this server and gets "Unknown site".
2. Cloudflare: an origin certificate for `*.us4atx.com`, saved on the server for Caddy.
3. Caddy: one block, after which `caddy validate` and reload. The sites with their own block keep it.

       *.us4atx.com {
         tls <certificate> <key>
         reverse_proxy 127.0.0.1:8800
       }

4. `FI_WILDCARD_HOSTING=1` in `/etc/funintended.env`, then restart `funintended`.

Check: Fun Intended Admin > Hosting shows automatic hosting on, and a new client's two sites say Live.

Secrets (admin password, FI_SECRET, Supabase keys) live only on the server, never in this repo.

## Sign in from US4 Site Admin

US4 super admins can manage Fun Intended from **US4 Site Admin → Manage → Fun Intended** with their US4 sign-in
(no second password). Add these to the backend's environment on the server and restart it:

- `FI_US4_SUPABASE_URL=https://db.us4atx.com` – the US4 Supabase. Leaving it out turns US4 sign-in off.
- `FI_US4_SERVICE_KEY` – that Supabase's service_role key. Not needed when `SUPABASE_URL` already points at the same
  Supabase (Fun Intended's data lives there too): `SUPABASE_SERVICE_ROLE_KEY` is used.
- `FI_ALLOWED_ORIGIN` – leave unset (any site may call the API; every call still needs a sign-in token), or list
  addresses separated by commas, including `https://us4-app-admin.us4atx.com`.

Check it: `https://us4-app-funbackend.us4atx.com/api/health` shows `"us4SignIn": true`.

## Fun Intended Admin and subscriptions

The admin screens live at `https://us4-app-fun.us4atx.com` under **Fun Intended Admin** (repo `us4appsuite`). They use the
US4 sign-in above, so if `FI_ALLOWED_ORIGIN` is set it must include that address too.

- `FI_RESEND_API_KEY`, `FI_MAIL_FROM` – welcome emails, trial reminders and payment links. Without them nothing is emailed.
- `FI_SECRET` – also encrypts the saved Stripe keys. If it changes, save the Stripe keys again.
- `FI_ADMIN_REDIRECT=1` – send the old panel's address to Fun Intended Admin (`/?classic=1` still opens the old panel).
  `FI_ADMIN_URL` changes where it goes.
- Stripe's webhook address is `https://us4-app-funbackend.us4atx.com/api/stripe/webhook`.
- `server.mjs` checks trials every hour: a reminder 3 days before the end, then the client's sites pause.

Tests: `npm test`.
