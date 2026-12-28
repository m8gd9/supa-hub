# supa-hub

catalog of personal supa.dog services and a minimal frontend for cobalt.

## what's inside

- `apps/home` — static home page with the service catalog, search, filters and statuses.
- `apps/cobalt` — cobalt web interface (separate upstream project: https://github.com/imputnet/cobalt, agpl-3.0).
- `server` — static file serving, `/api/cobalt` proxy, temporary download links and `/api/status`.
- `tests/status.test.js` — status formatting test.

## running

requires node.js 20.19+.

```bash
npm start                 # home page and Cobalt on localhost
npm run status            # standalone HTTP endpoint /api/status
npm test
npm run build             # build static files into .local/release
```

## configuration

all parameters are read from the environment (`server/config.js`):

| variable | default | purpose |
| --- | --- | --- |
| `HOME_PORT`, `COBALT_PORT`, `STATUS_PORT`, `MEDIA_PORT`, `GATEWAY_PORT` | `3191`–`3196` | ports for local servers |
| `BIND_HOST` | `127.0.0.1` | listen interface |
| `COBALT_API_URL` | `http://127.0.0.1:9000` | cobalt api address |
| `COBALT_PUBLIC_ORIGIN` | `https://cobalt.supa.dog` | public cobalt origin for origin checks and `/tunnel` links |
| `COBALT_GATEWAY_HOST` | `cobalt.supa.dog` | host for `--gateway` mode |
| `STATUS_TARGETS` | `[]` | json array of checks: `[{"host":"music.supa.dog","url":"https://music.supa.dog/health","mode":"health"}]` |

example:

```bash
export COBALT_API_URL=http://127.0.0.1:9000
export COBALT_PUBLIC_ORIGIN=https://cobalt.supa.dog
export STATUS_TARGETS='[{"host":"music.supa.dog","url":"https://music.supa.dog/health","mode":"health"}]'
npm start
```

without `STATUS_TARGETS`, no checks are polled and `/api/status` returns `{}`.

## catalog

the service list lives in `server/catalog.json`, the home page template in `apps/home/index.html`.
cobalt is not modified in this repository; its license and sources are available in the separate `m8gd9/cobalt` repository.
