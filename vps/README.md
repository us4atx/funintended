# VPS deploy files

Used on the Ubuntu VPS that serves the five FunIntended sites under us4atx.com.

- `server.mjs` – Node server for the API and static sites.
- `make-sites.sh` – builds `sites/<host>/` from an `app/` folder (apps/*/public + shared) with each site's `config.js`
  for the original five sites. Sites of clients created later are served straight from `app/` (no rebuild needed).
- `provisioner/` – the hosting agent that gives every new client its two HTTPS sites (Caddy block + certificate).
  Install once as root with `sh provisioner/install.sh`; logs in `journalctl -u funintended-provision`.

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
