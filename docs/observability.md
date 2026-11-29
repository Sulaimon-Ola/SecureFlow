# SecureFlow observability

The Express API serves Prometheus metrics on a separate listener when `METRICS_PORT` is set. The monitoring overlay sets port 9464 and attaches the API to its monitoring network. Compose publishes neither the exporter nor PostgreSQL. Nginx sends storefront API traffic to port 3000. Prometheus and authenticated Grafana bind to host loopback for the experiment.

## Start local monitoring

Use the [container guide](containerization.md) to build the application images and set the two database secret paths. In the same shell, create a separate Grafana password file protected by its private parent directory. The non-root Grafana container needs to read the mounted file.

```sh
grafana_secret_dir=$(mktemp -d)
export GRAFANA_PASSWORD_FILE="$grafana_secret_dir/password"
openssl rand -hex 32 > "$GRAFANA_PASSWORD_FILE"
chmod 644 "$GRAFANA_PASSWORD_FILE"
docker compose -f compose.yaml -f compose.local.yaml -f compose.monitoring.yaml up --build --wait
```

Open Prometheus at http://127.0.0.1:9090/targets and Grafana at http://127.0.0.1:3100/d/secureflow-overview. Sign into Grafana as `admin` using the file value. Anonymous access and sign-up are disabled. Use the same files when reusing existing volumes. Restarting a service preserves stored metrics and Grafana configuration. Removing disposable volumes erases that history.

For staged experiments, use the verified `API_IMAGE` and `WEB_IMAGE` digests and fresh secret files. Run the overlay with `-p secureflow-observe -f compose.yaml -f compose.staging.yaml -f compose.monitoring.yaml`. After startup, run the following with the same project:

```sh
docker compose -p secureflow-observe -f compose.yaml -f compose.staging.yaml -f compose.monitoring.yaml \
  exec -T db psql -v ON_ERROR_STOP=1 -U postgres -d secureflow < deploy/staging-fixture.sql
node scripts/staging-smoke.mjs
node scripts/performance-workload.mjs http://127.0.0.1:8089/api/products
node scripts/verify-recovery.mjs --confirm-disposable
docker compose -p secureflow-observe -f compose.yaml -f compose.staging.yaml -f compose.monitoring.yaml down --volumes
```

The fixture insert and volume removal are for disposable infrastructure. The recovery script stops only the API in the named project and restarts it even if failure detection times out. Ensure bind-mounted monitoring files and the database initializer are readable by the container accounts when checking out with a restrictive umask.

## Metrics and queries

Prometheus scrapes every five seconds with a four-second timeout. Local storage is capped by seven days or 256 MB, whichever is reached first. Grafana provisions the data source and six panels from checked-in files. Its panels use `$__rate_interval` and the following queries use a one-minute window for command-line verification.

| Signal | PromQL |
| --- | --- |
| Request rate | `sum(rate(secureflow_http_requests_total[1m]))` |
| API 5xx responses per second | `sum(rate(secureflow_http_requests_total{status_class="5xx"}[1m])) or vector(0)` |
| p95 server response time in seconds | `histogram_quantile(0.95, sum by (le) (rate(secureflow_http_request_duration_seconds_bucket[1m])))` |
| Scrape availability | `up{job="secureflow-api"}` |
| Schema and database readiness | `max(secureflow_ready) or vector(0)` |
| Process RSS and CPU | `process_resident_memory_bytes{job="secureflow-api"}` and `rate(process_cpu_seconds_total{job="secureflow-api"}[1m])` |

The request counter and histogram use an allowlist of Express route templates and HTTP methods. Unknown routes and methods map to fixed values. No raw URLs, query strings, identifiers or payloads are labels. The duration covers completed API responses and excludes network time. The 5xx series counts Express responses, so an Nginx 502 during API downtime appears in readiness testing and scrape health. This stack has no alert notifications, long-term remote storage, distributed logs or traces.

```sh
curl --fail --get --data-urlencode 'query=up{job="secureflow-api"}' http://127.0.0.1:9090/api/v1/query
```

[Prometheus configuration](https://prometheus.io/docs/prometheus/latest/configuration/configuration/) · [Histogram practices](https://prometheus.io/docs/practices/histograms/) · [Grafana provisioning](https://grafana.com/docs/grafana/latest/administration/provisioning/)

## Monitoring image scan results

Supplementary scans of the pinned images loaded by Docker reported two HIGH entries in Prometheus 3.16.0 (one unique CVE) and fifteen HIGH entries in Grafana 13.3.2 (seven unique CVEs). Both had zero CRITICAL entries. These were the latest stable upstream tags observed on 29 November 2026. Some results repeat across binaries. The [transcript](evidence/phase-6.txt) lists the observed package and fix versions.

The mandatory Trivy gate continues to cover the repository and deployed API and web images. The monitoring overlay is optional and limited to a password-protected, loopback-bound disposable lab. Do not expose it to other users or attach it to production. Reassess the pinned images and retest after upstream rebuilds address the remaining findings.
