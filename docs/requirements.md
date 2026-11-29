# Technical requirements and acceptance criteria

## Application

- Display active products with name, description, currency, price, and availability. Administrators can create, edit, and archive products. Archived products retain their order history and cannot be ordered.
- Protect write operations on the product API with server-side administrator authentication. Keep credentials out of the frontend bundle and repository. Production uses HTTPS. Use fictional data throughout the case study.
- Accept an order with one or more distinct products and positive integer quantities. Derive prices from the database and store integer minor-unit prices in one configured currency. Store the price and product name at purchase time.
- Commit the order, lines and stock updates in one PostgreSQL transaction. Lock product rows in a consistent order and reject insufficient stock with HTTP 409. A concurrent test must show that stock cannot go negative. An idempotency key must return the original order for an identical retry and reject reuse with a different payload.
- Validate request bodies, path parameters, lengths and numeric bounds. Return structured errors with appropriate status codes and keep credentials and stack traces out of responses. Include a database-aware readiness endpoint.
- Store ordered SQL migrations with the API. Run migrations against an empty database and rerun the migration command to demonstrate safe repeats. Enforce foreign keys, positive quantities and nonnegative stock at the database level.

## Delivery and verification

| Phase | Acceptance criteria |
| --- | --- |
| 1 | npm resolves both workspaces from a shared lockfile. Architecture and delivery Mermaid files parse. Requirements, decisions and evidence index are in place. |
| 2 | Start both apps and PostgreSQL locally. Demonstrate listing, authorized product management, successful order placement and rejection of invalid or out-of-stock orders. |
| 3 | Use short-lived branches and PRs to main. Add a CI workflow for PRs and main pushes, and require successful checks before merge through GitHub branch protection or rulesets. Record actual hosted behavior when access permits. |
| 4 | Build separate non-root app images from reviewed digest-pinned base images and the workspace lockfile. Use separate Compose project names, volumes, ports and configuration for local and staging. A separate CD workflow accepts successful main CI only, uses the exact verified SHA, serializes staging deployment, runs migrations and smoke checks, and records the image digests. Production needs a separate manual workflow, a verified staging candidate and GitHub Environment approval with self-review disabled where supported. Leave production deployment disabled until authorized and the gate is verified. |
| 5 | Run Vitest unit tests, Supertest integration tests with PostgreSQL, and Playwright storefront and admin journeys. Upload test and coverage reports even on test failure. Enforce 80% lines, statements and functions and 75% branches per application workspace across its owned runtime code, including unexercised files. Fail CI on any HIGH or CRITICAL Trivy dependency or image finding, including unfixed findings, and on scanner failure. Retain the scan report for triage. |
| 6 | Expose request count, error count and request duration by normalized route and status class on an internal metrics route. Use Prometheus and Grafana for request rate, 5xx rate and p95 duration. Measure build time, test coverage, staging success, lead time and controlled workload latency. |
| 7 | Repeat clean setup, build, tests and staging verification. Archive commands, environment details, sanitized outputs and hosted run URLs where available. Reconcile the evidence index with observed results. |

## KPI protocol

| Metric | How to collect it |
| --- | --- |
| Build duration | Wall-clock seconds for the build step from comparable workflow logs. Report sample count and median. Record runner, cache state and commit SHA. |
| Coverage | Report all four percentages per workspace from Vitest output and record the commit and configured thresholds. |
| Staging deployment success | Verified staging deployments divided by attempted staging deployments over a stated window. Count each retry as a separate attempt and record skipped runs separately. |
| Change lead time | Time from merge on main to a successful staging smoke check for that SHA. Report median and sample count. |
| Application latency and errors | Run a fixed workload with recorded data, concurrency, warm-up and duration. Capture p95 request latency and HTTP 5xx rate for that interval. |

Compare the documented manual workflow and the automated workflow on comparable commits and infrastructure when feasible. Keep methods, raw logs and sample sizes in the evidence register. Report missing baselines and measurements as pending. Use the measured data to support any claim about improvement.
