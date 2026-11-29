# SecureFlow

SecureFlow is a fictional e-commerce case study for IU Task 1, Implementing DevOps for a Web Application. The product scope covers a catalog, product administration, and order placement with stock tracking.

## Repository

| Path | Purpose |
| --- | --- |
| `apps/web` | React and Vite workspace for storefront and administration |
| `apps/api` | Express workspace for the HTTP API, PostgreSQL migrations and integration tests |
| `docs/diagrams` | Editable Mermaid figures for the planned architecture and delivery flow |
| `docs/evidence` | Sanitized verification records |
| [EVIDENCE.md](EVIDENCE.md) | Academic requirement and evidence index |
| [DECISIONS.md](DECISIONS.md) | Technical choices and trade-offs |
| [Technical requirements](docs/requirements.md) | Application and delivery acceptance criteria |

## Phase 1 verification

From the repository root, use Node.js 24.22.3 and npm 11.19.1.

```sh
node --version
npm --version
npm ci --no-audit --no-fund
npm ls --workspaces --depth=0
```

Phase 1 establishes the design and the npm workspace. Runtime dependencies, executable application features, workflows, and infrastructure are scheduled for the implementation phases listed in the requirements.

## Run the Phase 2 application

Prerequisites are Node.js and npm pinned above, plus PostgreSQL 17. Docker is one way to run a disposable local instance. The trust setting below is for this loopback-bound development database only. For an existing PostgreSQL instance, create equivalent application and test databases and use connection URLs appropriate to that instance.

```sh
npm ci --no-audit --no-fund
docker run -d --name secureflow-local-db -e POSTGRES_HOST_AUTH_METHOD=trust -p 127.0.0.1:55432:5432 postgres:17-alpine
docker exec secureflow-local-db pg_isready -U postgres
docker exec secureflow-local-db createdb -U postgres secureflow
docker exec secureflow-local-db createdb -U postgres secureflow_test
cp -n apps/api/.env.example apps/api/.env
npm run migrate -w @secureflow/api
```

Wait for PostgreSQL to accept connections before creating the databases. Generate a local administrator token with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` and put it in the ignored `apps/api/.env` file. Start each application in its own terminal from the repo root.

```sh
npm run dev -w @secureflow/api
npm run dev -w @secureflow/web
```

Open the Vite URL, normally `http://localhost:5173`. The database starts with an empty catalogue. Open **Administration**, enter your local token and create a fictional product with stock. Browse to its details, add it to the cart, check out, and check the order confirmation and remaining stock. The dev server proxies same-origin `/api` requests to Express.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Required PostgreSQL connection URL for API and migrations. |
| `TEST_DATABASE_URL` | Required for integration tests. Use a disposable database with permission to create and drop an isolated schema. |
| `ADMIN_TOKEN` | Local administrator secret of at least 24 characters. If absent or too short, all administrator writes are disabled. |
| `NODE_ENV` | Set to `production` in production to disable administrator writes even when a token is present. |
| `HOST`, `PORT` | Express binding. Defaults to `127.0.0.1:3000`. |
| `WEB_ORIGIN` | Optional exact browser origin for cross-origin API access. Leave unset for the same-origin proxy. |
| `API_PROXY_TARGET` | Optional Vite proxy upstream, defaulting to `http://127.0.0.1:3000`. Applies to dev and preview. |

```sh
export TEST_DATABASE_URL=postgresql://postgres@127.0.0.1:55432/secureflow_test
npm run lint
npm test
npm run coverage
npm run build
```

Coverage is enforced per application workspace and written to `coverage/index.html` and `coverage/coverage-summary.json`. The frontend build writes `apps/web/dist`. The API runs as native JavaScript and its build command checks the two executable entry points. For local inspection of built assets, use `npm run preview -w @secureflow/web` with the API running. A future deployment must route `/api` to Express and other client routes to the SPA entry document.

### API surface

| Method and path | Behavior |
| --- | --- |
| `GET /api/health`, `GET /api/ready` | Process liveness and PostgreSQL schema readiness. |
| `GET /api/products`, `GET /api/products/:id` | Active catalogue and details. |
| `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id` | Token-protected create, replace and archive. PUT requires the current `revision` from the read response. |
| `POST /api/orders` | Accepts `{ "items": [{ "productId": 1, "quantity": 1 }] }` and an `Idempotency-Key` UUID header. |
| `GET /api/orders/:id` | Returns order status, item snapshots and total by opaque UUID. |

The local token is held in memory in the admin page. Phase 2 has no user accounts, payment processing, or audited administrator identities. The order UUID is a bearer reference for a fictional order containing no personal information. The cart and retry key are kept for the current SPA session in memory, so a full reload clears them. Use localhost or HTTPS for the browser checkout's UUID generation. Production release and browser automation in CI are later phases.

## Contribute and verify changes

Use a short-lived branch and open a pull request against `main`. The CI workflow lints, migrates a PostgreSQL database, runs the tests with coverage gates, and builds the application. See the [Git and CI workflow](docs/ci-workflow.md) for triggers, review steps, quality artifacts and branch protection instructions.

## Containers and delivery

See the [container guide](docs/containerization.md) to build and run separate local and staging Compose projects. The [delivery strategy](docs/delivery-strategy.md) describes how successful main CI runs qualify immutable staging candidates, how to verify a rollback, and how to review a production candidate with deployment disabled.

## Browser tests and security gates

The [testing strategy](docs/testing-strategy.md) explains how to run Playwright against a disposable PostgreSQL database. The [DevSecOps policy](docs/devsecops.md) covers Trivy reports, failure handling, and exact-digest staging checks.

## Monitoring and KPI evaluation

The [observability guide](docs/observability.md) starts the optional Prometheus and Grafana overlay and documents the workload and recovery commands. The [KPI evaluation](docs/kpi-evaluation.md) records hosted delivery measurements and the limits of the local performance experiment.

## Final verification and academic evidence

The [Phase 7 transcript](docs/evidence/phase-7.txt) documents the clean-room application, staging, monitoring, security and recovery checks. The [academic evidence matrix](docs/academic/EVIDENCE-MATRIX.md) indexes commands, run URLs, limitations and figures for the case study.
