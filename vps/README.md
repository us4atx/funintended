# VPS deploy

The Ubuntu VPS serves the five FunIntended sites under us4atx.com from one Node process
(systemd service `funintended`, code in `/opt/funintended`, settings in `/etc/funintended.env`).

## Automatic deploys

Every push to `main` runs `.github/workflows/deploy-vps.yml` (pushes that only touch `*.md` or
`tools/` are skipped). It can also be run by hand from the repo's **Actions** tab.

The workflow packages the apps and opens a single SSH connection to the VPS, where
`vps/deploy.sh`:

1. **Backs up the database first.** With Supabase configured it saves the `fi_documents` table
   through the REST API and, for the self-hosted Supabase on the VPS, a full `pg_dump` of its
   Postgres from the `supabase-db` container. An old local data file (`FI_DEV_STORE`) is saved too
   if it still exists. `/etc/funintended.env` is only read, never changed. Backups go to
   `/var/backups/funintended/` (gzipped JSON, last 60 kept). If the backup fails, nothing is deployed.
2. Builds the new release and the five `sites/<host>/` folders with `make-sites.sh`.
3. Swaps it into `/opt/funintended` (the previous one is kept as `/opt/funintended.prev`) and restarts.
4. Checks the backend answers. If not, it puts the previous release back automatically.

GitHub secrets used: `VPS_SSH_KEY` (a deploy-only private key), `VPS_HOST`, `VPS_KNOWN_HOSTS`.

## Restoring a backup

Data file: `gunzip -c /var/backups/funintended/datafile-<stamp>.json.gz > /var/lib/funintended/data.json && systemctl restart funintended`

Supabase full dump: `gunzip -c supabase-pgdump-<stamp>.sql.gz | docker exec -i <supabase-db container> psql -U postgres -d postgres`

Supabase table only: each row in `supabase-fi_documents-<stamp>.json.gz` is `{key, data, updated_at}`; upsert them back into `fi_documents`.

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
