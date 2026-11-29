# Academic evidence register

Phases 1 and 2 are complete locally. The architecture and delivery diagrams describe the intended system. Hosted runs, screenshots, deployments and KPI samples are pending.

| ID | Requirement | Report reference | Evidence and status |
| --- | --- | --- | --- |
| E01 | Monorepo and reproducible installation | Implementation, repository structure | [Local verification transcript](docs/evidence/phase-1.txt), [workspace manifest](package.json), [lockfile](package-lock.json). Verified locally. |
| E02 | Architecture, requirements and technical justification | Design, Figure 1 | [Architecture Mermaid source](docs/diagrams/01-architecture.mmd), [requirements](docs/requirements.md), [decisions](DECISIONS.md), [parse results](docs/evidence/phase-1.txt). Design verified for syntax. |
| E03 | Working application, migrations and input validation | Implementation, functional verification | [API](apps/api/src/app.js), [order transaction](apps/api/src/orders.js), [migration](apps/api/migrations/001_catalog_orders.sql), [storefront](apps/web/src/App.jsx), [local runtime evidence](docs/evidence/phase-2.txt). Verified locally. |
| E04 | Version control, branching, separate CI and CD, triggers and gates | Delivery, Figure 2 | [Delivery Mermaid source](docs/diagrams/02-delivery.mmd), [parse results](docs/evidence/phase-1.txt). Workflow runs and protection settings pending Phases 3–4. |
| E05 | Containerization and multiple environments | Delivery, environment verification | [Delivery acceptance criteria](docs/requirements.md#delivery-and-verification). Image builds, staging smoke checks and gate evidence pending Phase 4. |
| E06 | Automated tests, coverage and vulnerability checks | Quality and security | [Test and coverage output](docs/evidence/phase-2.txt), [threshold configuration](vitest.config.js). Verified locally. Hosted CI, Trivy and automated browser suites are pending. |
| E07 | Monitoring and measurable delivery improvements | Results, KPI evaluation | [Measurement protocol](docs/requirements.md#kpi-protocol). Dashboards, baseline and measured results pending Phase 6. |
| E08 | Reproducible verification and execution evidence | Verification and limitations | [Setup commands](README.md#phase-1-verification) and local transcripts for [Phase 1](docs/evidence/phase-1.txt) and [Phase 2](docs/evidence/phase-2.txt). Full-system rerun pending Phase 7. |

Figure numbers and report sections are reference labels for the eventual academic report. Keep implementation instructions and raw evidence here and cite only the relevant figures and results in the 10-page main report.

## Reproduce the diagram check

Run from the repository root. The temporary installation keeps the validator dependencies out of the application lockfile.

```sh
tools_dir=$(mktemp -d)
npm install --prefix "$tools_dir" --cache "$tools_dir/cache" --no-audit --no-fund --ignore-scripts mermaid@11.12.2 jsdom@27.0.1
cp docs/evidence/check-diagrams.mjs "$tools_dir/check.mjs"
node "$tools_dir/check.mjs" docs/diagrams/*.mmd
```

## Phase 2 local results

| Check | Observed result |
| --- | --- |
| `npm ci --no-audit --no-fund` and `npm ls --depth=0` | Clean install and workspace/tool versions recorded. |
| `npm run migrate -w @secureflow/api` twice | PostgreSQL 17.12 applied `001_catalog_orders.sql` to an empty database. The rerun reported up to date and `schema_migrations` contained one row. |
| `npm run lint`, `npm test`, `npm run coverage` | Lint passed. Both test executions passed 23 tests across three files. Supertest exercised real PostgreSQL, including rollback, concurrent last-unit orders and concurrent retries. |
| `npm run build` | Vite built the production assets. Node syntax checks passed for the API and migration entry points. |
| [Browser smoke](docs/evidence/browser-smoke.mjs) | Chromium verified catalogue loading, administrator product creation, cart, checkout, reload of order confirmation, and stock decrement through a locally built frontend and live API. The catalogue fit a 390 px viewport. |

| Workspace | Lines | Statements | Functions | Branches |
| --- | ---: | ---: | ---: | ---: |
| API | 91.28% | 90.53% | 88.57% | 96.97% |
| Web | 99.19% | 97.35% | 98.28% | 89.61% |

Both workspaces met the 80% lines, statements and functions threshold and the 75% branches threshold. Coverage comes from Vitest and includes unexercised entry points. The Chromium smoke is separate. The application is JavaScript, so no static type check was run. Initial checks exposed an unwritable npm cache and an incompatible JSX lint plugin. Using a writable cache and JSX-aware parser resolved those issues. The final [transcript](docs/evidence/phase-2.txt) records the successful rerun. No GitHub-hosted runs, staging deployments, Trivy results or delivery KPIs were collected during Phase 2.

## Reproduce the Phase 2 browser smoke

With a local application database migrated, start the development API and build and preview the frontend. Export the same local administrator token in your smoke-test shell. The test creates a uniquely named fictional product and places one order, so use a disposable application database.

```sh
browser_tools=$(mktemp -d)
npm install --prefix "$browser_tools" --no-audit --no-fund playwright@1.65.1
cp docs/evidence/browser-smoke.mjs "$browser_tools/browser-smoke.mjs"
CHROMIUM_PATH=/usr/bin/chromium node "$browser_tools/browser-smoke.mjs"
```

The default target is `http://localhost:4173`. Set `SMOKE_URL` to override it. If using Playwright-managed Chromium, install it with `"$browser_tools/node_modules/.bin/playwright" install chromium` and omit `CHROMIUM_PATH`.

## Phase 3 CI evidence

| ID | Report reference | Observed result |
| --- | --- | --- |
| E09 | Delivery pipeline and review | [CI workflow](.github/workflows/ci.yml) and [branching and verification procedure](docs/ci-workflow.md). Actionlint passed locally. |
| E10 | Quality gate and build results | [Local Phase 3 transcript](docs/evidence/phase-3.txt). PostgreSQL 17 health check and migration rerun passed. 23 tests passed with and without coverage. Workflow build command took 866 ms locally. |
| E11 | Coverage gate demonstration | [Local negative and positive results](docs/evidence/phase-3.txt). Each workspace independently failed with its branch coverage threshold temporarily set to 100%. The regular thresholds passed. |
| E12 | Review and branch protection | GitHub CLI authentication was rejected and the environment proxy denied access to `api.github.com`. The protection and ruleset endpoints could not be read. Protection remains unverified. [Admin configuration procedure](docs/ci-workflow.md#main-branch-protection) |

Phase 3 local coverage matches Phase 2. The build duration is one observation from the local Cloud shell. Deployment KPIs remain pending.

| ID | Report reference | Hosted observation |
| --- | --- | --- |
| E13 | Quality gate, Figure 3 | [Controlled failure](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46297493441) at `9ae0ba1`. **Quality gates** failed at testing, skipped the build and uploaded reports. [Screenshot](docs/evidence/screenshots/phase-3-ci-failure.png) |
| E14 | Quality gate recovery, Figure 4 | [Corrected run](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46297593806) at `bfa09ff`. **Quality gates** passed and uploaded reports. GitHub recorded 38 s total and public step timestamps give 1 s for the build step at one-second resolution. [Screenshot](docs/evidence/screenshots/phase-3-ci-recovery.png) |

Both hosted runs were on the isolated demonstration branch. The [feature branch compare page](https://github.com/Sulaimon-Ola/SecureFlow/compare/main...feature/phase-3-ci?expand=1) is available, but opening a PR through `gh pr create` failed at the blocked GitHub GraphQL endpoint. The ordinary PR-triggered check and repository protection remain pending. The recovery run verifies that hosted coverage gates passed. The exact hosted coverage and test counts require signed-in access to the reports. See the [Phase 3 transcript](docs/evidence/phase-3.txt) for timestamps and access errors.
