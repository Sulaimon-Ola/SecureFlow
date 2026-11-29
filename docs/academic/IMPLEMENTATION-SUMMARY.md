# SecureFlow implementation summary

SecureFlow is a fictional e-commerce case study. Its React/Vite storefront and Express API use PostgreSQL for products, inventory, orders and migration history. The purchase transaction preserves price and product snapshots, uses an idempotency key, and locks stock to prevent overselling.

GitHub hosts short-lived branches, pull requests and protected main. CI runs on pull requests and main pushes. It validates lint, migrations, tests, coverage, the build, browser journeys and repository vulnerabilities. A separate delivery workflow accepts successful main-push CI, checks out the same revision, builds and publishes images to GHCR and scans both immutable digests before starting ephemeral staging. The staging job migrates its disposable database, waits for readiness, tests a real checkout and cleans up. A separate manual workflow validates a staging candidate and supports an optional approval rehearsal. It has no production deployment action.

The optional lab overlay exposes a private API metrics listener to Prometheus and provisions a Grafana dashboard. The dashboard tracks request rate, server errors, latency, readiness, scrape health, memory and CPU. A repeatable catalogue workload and a controlled API interruption generate measured observations.

Use the [evidence matrix](EVIDENCE-MATRIX.md) for report planning, the [figure register](FIGURE-REGISTER.md) to select visuals, and the [KPI summary](KPI-SUMMARY.md) for calculations. These files are supporting materials for the ten-page report.
