# Deploying Hoardr

One Docker image, one data volume, behind your own TLS reverse proxy. Built from the repository's
[Dockerfile](../../Dockerfile). Ticket: [TICKET-PLAT-04](tickets/TICKET-PLAT-04-docker-deployment.md).

## Run it

```bash
git clone <this repo> collections && cd collections
cp docker-compose.example.yml docker-compose.yml   # adjust the port or volume if needed
docker compose up -d --build
docker compose ps                                  # STATUS shows "(healthy)" once /healthz answers
```

The image runs `node src/server.ts --prod` as the unprivileged `node` user, listens on `PORT` (3000), and applies
database migrations at startup. If a migration fails, the container exits instead of serving, so check
`docker compose logs` when it keeps restarting.

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `3000` | Port inside the container. |
| `DATA_DIR` | `/data` | Where `db.sqlite` and `uploads/` live. Leave it as is and mount a volume there. |
| `TRUST_PROXY` | off | Express "trust proxy". Set it to the number of proxies in front (usually `1`). See below. |
| `JACKET_URL` | unset | The jacket tracker, e.g. `https://jacket.domain.com`. Set: pages load its `s.js` and `/api` calls are reported to it. Unset: nothing is sent. |
| `JACKET_TOKEN` | unset | This site's token from jacket's `sites.json`, for the `/api` reports. |

## Without Docker (systemd)

On any Linux with systemd and Node 26 or newer on the `PATH` (`/usr/bin` or `/usr/local/bin`, not an nvm
install). The unit is [deploy/collections.service](../../deploy/collections.service): it runs `npm start` in your
checkout as your user, starts on boot and restarts after a crash. Data stays in the checkout's `data/` folder, as
with a manual `npm start`.

One-time setup, from the checkout, as the user that does the `git pull` (stop any `npm start` you run by hand first):

```bash
echo 'PORT=8080' | sudo tee /etc/collections.env   # the port; TRUST_PROXY=1 goes here too when behind a proxy
sed "s|^User=.*|User=$USER|; s|^WorkingDirectory=.*|WorkingDirectory=$PWD|" deploy/collections.service   | sudo tee /etc/systemd/system/collections.service
sudo systemctl daemon-reload && sudo systemctl enable --now collections
curl -fsS http://127.0.0.1:8080/healthz && echo ok
```

Deploying a new version is then `git pull && npm ci && npm run build && sudo systemctl restart collections`. Change the port
by editing `/etc/collections.env` and restarting. `journalctl -u collections -f` shows the log.

The app listens on all interfaces. Unless it sits behind a proxy on the same host (below), open the port in the
firewall. If you set `TRUST_PROXY`, block it instead so only the proxy can reach it.

## Upgrade

```bash
git pull
docker compose up -d --build
```

Back up `/data` first (below). New migrations run on startup. There is no downgrade: to go back, restore the backup
together with the older version.

## Data and backups

Everything the app stores lives in the `/data` volume:

- `db.sqlite` (plus `db.sqlite-wal` / `db.sqlite-shm` while running): collections, fields, items, settings, the
  admin password hash and sessions
- `uploads/`: item images, two WebP files per image (`<uuid>.webp`, `<uuid>.thumb.webp`)

Images can be JPEG, PNG, WebP, GIF, AVIF or TIFF. **HEIC photos aren't supported**: the prebuilt `sharp` decodes HEIF
only as AVIF. iPhones usually convert to JPEG when a browser uploads a photo; otherwise export it as JPEG first.

**That volume is the backup target.** For a consistent copy, stop the container first, or use the in-app export
zip (TICKET-BAK-01):

```bash
docker compose stop
docker run --rm -v collections_collections-data:/data -v "$PWD":/backup busybox \
  tar czf /backup/collections-data-$(date +%F).tgz -C /data .
docker compose start
```

The volume name is `<project>_collections-data`; `docker volume ls` shows it. If you bind-mount a host folder
instead of a named volume, make it writable by uid 1000 (`chown 1000:1000 <folder>`).

## Reverse proxy

The app speaks plain HTTP and expects a reverse proxy on the same host to terminate TLS. The example compose file
publishes the port on `127.0.0.1` only, so the proxy is the only way in.

The proxy must:

- serve HTTPS. The session cookie is `Secure`, so logging in over plain HTTP doesn't work.
- forward `Host`, `X-Forwarded-Proto` and `X-Forwarded-For`.
- allow request bodies of at least 16 MB (image uploads are capped at 15 MB).

Set `TRUST_PROXY` to the number of proxies in front of the app, usually `1`. The app then believes the forwarded
scheme and client IP, which the `Secure` cookie and the login rate limit depend on (TICKET-AUTH-02). Never trust a
header from a client that bypasses the proxy, so don't publish the port beyond `127.0.0.1` when `TRUST_PROXY` is
set.

Caddy:

```caddyfile
collections.example.org {
  reverse_proxy 127.0.0.1:3000
}
```

nginx:

```nginx
location / {
  proxy_pass http://127.0.0.1:3000;
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-Proto $scheme;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  client_max_body_size 16m;
}
```

## Lost admin password

Reset it from a shell on the server. It asks for the new password twice without echoing it, sets it (at least
12 characters), and logs out every session:

```bash
docker compose exec collections npm run reset-password
# or, with plain docker:
docker exec -it <container> node scripts/reset-password.ts
```

For scripted use, pipe the password in instead (it's never accepted as an argument, so it can't land in shell
history or the process list):

```bash
printf '%s\n' "$NEW_PASSWORD" | docker compose exec -T collections node scripts/reset-password.ts --stdin
```

If setup never ran, this creates the admin, and `/setup` then returns 404. Outside Docker, run
`npm run reset-password` from the app folder with the same `DATA_DIR`.
