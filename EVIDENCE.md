# Academic evidence register

Phases 1 and 2 are complete locally. Phase 3 CI is merged and verified on GitHub. The ruleset requires a pull request and CI, with reviewer approval still outstanding as an enforcement control. Deployments and delivery KPI samples are pending.

| ID | Requirement | Report reference | Evidence and status |
| --- | --- | --- | --- |
| E01 | Monorepo and reproducible installation | Implementation, repository structure | [Local verification transcript](docs/evidence/phase-1.txt), [workspace manifest](package.json), [lockfile](package-lock.json). Verified locally. |
| E02 | Architecture, requirements and technical justification | Design, Figure 1 | [Architecture Mermaid source](docs/diagrams/01-architecture.mmd), [requirements](docs/requirements.md), [decisions](DECISIONS.md), [parse results](docs/evidence/phase-1.txt). Design verified for syntax. |
| E03 | Working application, migrations and input validation | Implementation, functional verification | [API](apps/api/src/app.js), [order transaction](apps/api/src/orders.js), [migration](apps/api/migrations/001_catalog_orders.sql), [storefront](apps/web/src/App.jsx), [local runtime evidence](docs/evidence/phase-2.txt). Verified locally. |
| E04 | Version control, branching, separate CI and CD, triggers and gates | Delivery, Figure 2 | [Delivery Mermaid source](docs/diagrams/02-delivery.mmd), [parse results](docs/evidence/phase-1.txt). [Phase 3 merge and ruleset verification](#phase-3-merge-verification). Continuous delivery remains pending. |
| E05 | Containerization and multiple environments | Delivery, environment verification | [Phase 4 verification](#phase-4-containerization-and-delivery). Local and hosted staging checks passed. [Hosted merge, registry and staging evidence](#phase-4-hosted-delivery-verification). Production approval remains unexercised. |
| E06 | Automated tests, coverage and vulnerability checks | Quality and security | [Test and coverage output](docs/evidence/phase-2.txt), [threshold configuration](vitest.config.js). Verified locally and through [hosted CI](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46300896132). Trivy and automated browser checks are recorded in [Phase 5](#phase-5-automated-testing-and-devsecops). |
| E07 | Monitoring and measurable delivery improvements | Results, KPI evaluation | [Measurement protocol](docs/requirements.md#kpi-protocol). [Phase 6 local measurements and hosted KPI evaluation](#phase-6-observability-and-kpi-evaluation). Comparable manual baseline unavailable. |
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
| E12 | Review and branch protection | GitHub’s public branch rules page confirmed an active ruleset. See the [verified controls and gaps](#phase-3-merge-verification). |

Phase 3 local coverage matches Phase 2. The build duration is one observation from the local Cloud shell. Deployment KPIs remain pending.

| ID | Report reference | Hosted observation |
| --- | --- | --- |
| E13 | Quality gate, Figure 3 | [Controlled failure](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46297493441) at `9ae0ba1`. **Quality gates** failed at testing, skipped the build and uploaded reports. [Screenshot](docs/evidence/screenshots/phase-3-ci-failure.png) |
| E14 | Quality gate recovery, Figure 4 | [Corrected run](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46297593806) at `bfa09ff`. **Quality gates** passed and uploaded reports. GitHub recorded 38 s total and public step timestamps give 1 s for the build step at one-second resolution. [Screenshot](docs/evidence/screenshots/phase-3-ci-recovery.png) |

Both demonstration runs were on the isolated evidence branch. The exact hosted coverage and test counts require signed-in access to the reports. See the [Phase 3 transcript](docs/evidence/phase-3.txt) for the original demonstration timestamps and access errors.

## Phase 3 merge verification

| ID | Check | Verified result |
| --- | --- | --- |
| E15 | Merged pull request | [PR #1](https://github.com/Sulaimon-Ola/SecureFlow/pull/1) merged into `main` at `c010818af493c3fa352a58ce0c9eee52925b6381`. Its [PR-triggered CI](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46297946896) passed. |
| E16 | Merge-triggered CI | [Run #46300896132](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46300896132) passed on the push of the merge SHA to `main` on 29 November 2026. The [Quality gates job](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46300896132/job/141465309075) passed lint, PostgreSQL migrations, tests and coverage, build, and report upload. GitHub displayed 40 s total. Build step timestamps were 19:26:52 to 19:26:53 UTC. |
| E17 | Effective protection on `main` | The [public branch rules page](https://github.com/Sulaimon-Ola/SecureFlow/rules?ref=refs%2Fheads%2Fmain) lists the enabled `protect-main` ruleset targeting `refs/heads/main`. It requires a pull request and the GitHub Actions `Quality gates` check, blocks branch deletion and non-fast-forward updates, and sets required approvals to **0**. The strict up-to-date status check policy is off. The public branches page reports no classic branch protection for `main`. |
| E18 | Local checks on the merge SHA | `git fetch origin`, `git switch main` and `git pull --ff-only origin main` updated a clean checkout. The tracked [CI workflow](.github/workflows/ci.yml) is present. `npm ci --no-audit --no-fund`, `npm run lint`, `npm test`, `npm run coverage` and `npm run build` passed. Both test invocations passed 23 tests against the configured PostgreSQL 17 service. Both workspaces met coverage thresholds. The local build took 0.834 s. |

The merge and CI checks are verified. Requiring at least one approving review and requiring branches to be up to date before merging remain gaps against the project’s documented protection settings.

## Phase 4 containerization and delivery

| ID | Check | Observed result |
| --- | --- | --- |
| E19 | Container images | Both Dockerfiles built from the workspace lockfile and pinned base images. Final warm builds took 3.511 s (API) and 0.172 s (web). The [transcript](docs/evidence/phase-4.txt) distinguishes image IDs from registry manifest digests. |
| E20 | Compose and staging, Figure 5 | Both project stacks were healthy at the same time with separate volumes and networks. Database ports were unpublished. Read-only API and web services ran as non-root. Migrations applied and reran safely. The staging deployment and smoke took 23.271 s and verified readiness, checkout, inventory and disabled admin writes. [Staging screenshot](docs/evidence/screenshots/phase-4-staging.png) |
| E21 | Staging recovery | A nonexistent web digest was rejected. Restoring the previously verified digest passed smoke again and preserved the prior order. The test covered recovery from an unavailable image on disposable infrastructure. Both stacks, their volumes and the test registry were removed. [Verification transcript](docs/evidence/phase-4.txt) |
| E22 | Local application and workflow quality | Clean install, lint, 25 tests, independent workspace coverage gates, build, actionlint, and Mermaid syntax checks passed. Production candidate validation rejected mutable tags in a local negative test. [Verification transcript](docs/evidence/phase-4.txt) |
| E23 | Hosted delivery and approval | [Staging CD](.github/workflows/cd-staging.yml) qualifies successful main CI builds. [Production approval rehearsal](.github/workflows/cd-production.yml) verifies a candidate and defaults to disabled. GHCR publication and hosted staging were subsequently verified after the merge. See the [hosted delivery evidence](#phase-4-hosted-delivery-verification). [Delivery strategy](docs/delivery-strategy.md) |


## Phase 4 hosted delivery verification

| ID | Check | Observed result |
| --- | --- | --- |
| E24 | Merged pull request and main CI | [PR #2](https://github.com/Sulaimon-Ola/SecureFlow/pull/2) merged at `91a86161eedb142d6942815a8a449742db7e53fb`. Local `main` fast-forwarded to the same commit via `git fetch origin`, `git switch main` and `git pull --ff-only origin main`. [Main CI #46302822197](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46302822197) passed on the merge push. |
| E25 | Automatic staging and release evidence | [CD Staging #46302883564](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46302883564) ran automatically via `workflow_run` for the same merge SHA and succeeded on 29 November 2026. The [job](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46302883564/job/141471563474) verified originating CI, published images, deployed staging, recorded the verified candidate, removed staging and uploaded `staging-evidence-1` (artifact ID `15327205071`). GitHub displayed 67 s total. The build-and-publish step spanned 19:47:57–19:48:31 UTC and deploy-and-smoke spanned 19:48:31–19:48:52 UTC, based on public step timestamps. |
| E26 | GHCR immutable manifests | For both images, an anonymous GHCR manifest HEAD request on tag `sha-91a86161eedb142d6942815a8a449742db7e53fb` returned HTTP 200 and a content digest. GET by that digest returned bytes whose SHA-256 matched. Both image configs carried the exact merge SHA in `org.opencontainers.image.revision`. See the table below. |
| E27 | PostgreSQL migrations and smoke | The hosted deploy step succeeded. At this SHA the step runs `scripts/deploy-staging.sh` with fail-fast and pipefail. That script requires a successful Compose migration before the API becomes healthy, then inserts PostgreSQL fixture data and validates readiness, order persistence, stock decrement and blocked admin writes. The public job page verified step outcomes. Detailed logs and downloaded artifact contents were unavailable in the signed-out environment. |
| E28 | Production remains disabled | The production workflow is manual and contains candidate verification plus an opt-in approval rehearsal that only prints a message. It has no deployment action. [Production workflow history](https://github.com/Sulaimon-Ola/SecureFlow/actions/workflows/cd-production.yml) showed zero runs. The repository variable and actual environment approval behavior were not independently verified. |

| GHCR image | Verified digest |
| --- | --- |
| `ghcr.io/sulaimon-ola/secureflow-api` | `sha256:c1a8b106d53551a034ab101746f156b8e13c5d1aea5233c6fc8dcc5cf6f8b386` |
| `ghcr.io/sulaimon-ola/secureflow-web` | `sha256:59bbbaaedf48d815c047f296ab113c15e519c1dafa02a4013727f644c4067572` |

Phase 4 is complete for containerization and ephemeral staging delivery. Main CI and CD Staging passed, so no corrective branch was needed. Production deployment stays disabled.

## Phase 5 automated testing and DevSecOps

| ID | Check | Observed result |
| --- | --- | --- |
| E29 | Application tests and coverage | Clean install, lint, build, actionlint and all 25 Vitest tests passed. API lines/statements/functions/branches **91.61/90.91/88.57/97.22%**. Web **99.19/97.35/98.28/89.61%**. Both workspace gates passed. [Transcript](docs/evidence/phase-5.txt) |
| E30 | Browser automation, Figure 6 | All seven Playwright tests passed in 6.0 s locally, against the built UI, real API and PostgreSQL fixture database. The suite exercised catalog, admin create/edit, checkout, persisted order, inventory, invalid requests, unauthorized access and narrow viewport behavior. [Checkout screenshot](docs/evidence/screenshots/phase-5-checkout.png) |
| E31 | Dependency vulnerability policy | Trivy 0.76.2 found zero HIGH/CRITICAL issues in the repository npm lockfile, including dev dependencies. The DB reported an update at 19:07:16 UTC on 29 November 2026. [Transcript](docs/evidence/phase-5.txt) |
| E32 | Controlled failure and remediation | Both previously published Phase 4 digests had six HIGH findings. The combined gate returned nonzero and blocked the next command. Removing npm tooling from the final API filesystem and switching to pinned slim Nginx produced zero HIGH/CRITICAL findings in both rebuilt digests. A missing manifest failed closed. [Transcript and CVE list](docs/evidence/phase-5.txt) |

Phase 5 applies a fail-closed repository scan in CI and exact-digest image scans before staging. Production remains disabled. See the [DevSecOps policy](docs/devsecops.md) and [testing strategy](docs/testing-strategy.md).

The rebuilt images also passed disposable Compose staging. PostgreSQL applied and safely reran the migration, the storefront smoke passed, and both services ran as non-root. Deploy and smoke took 20.346 s. The test registry and staging volume were removed. [Transcript](docs/evidence/phase-5.txt)

| ID | Hosted evidence | Observed result |
| --- | --- | --- |
| E33 | [Controlled GitHub failure](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46304140592), Figure 7 | Playwright and the repository scan passed. Scanning the unchanged Phase 4 API digest failed, the next step was skipped, and the reports were uploaded. [Screenshot](docs/evidence/screenshots/phase-5-security-failure.png) |
| E34 | [GitHub recovery](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46304176264), Figure 8 | Removing the demonstration scan allowed the job and progression step to pass. Playwright, the repository gate and artifact upload passed. [Screenshot](docs/evidence/screenshots/phase-5-security-recovery.png) |

The two demonstration runs above used the isolated evidence branch. The merged PR and main-branch delivery are recorded below.

### Phase 5 merge and hosted delivery

| ID | Check | Verified result |
| --- | --- | --- |
| E35 | Merged PR and synchronized checkout | [PR #3](https://github.com/Sulaimon-Ola/SecureFlow/pull/3) merged at `f654f26220b39d043156ff3d0a1aa37655e0f19a` on 29 November 2026. The [PR CI run](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46304572077) passed. Local `main` fast-forwarded to the merge SHA and was clean before this evidence edit. |
| E36 | Main CI, browser suite and repository gate | [CI #46304861101](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46304861101) passed in **79 s**. The [job](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46304861101/job/141477774752) shows successful lint, migrations, tests, workspace coverage gates, build, Playwright and Trivy. The exact merged suite defines seven tests with no skips, filters or retries, and the full Playwright command succeeded. Step timestamps show 4 s for Playwright and 6 s for the repository scan. Artifact `quality-reports` has ID `15327253799`. |
| E37 | Automatic CD and image scan gate | [CD Staging #46304993746](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46304993746) was triggered via `workflow_run` for the merge SHA and passed in **93 s**. Its [job](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46304993746/job/141478187756) verified originating CI and built and published in 32 s. The fail-closed scan step cleared both published digests for HIGH and CRITICAL findings, including unfixed findings, from 20:11:23 to 20:11:32 UTC. Deployment started after the scan completed. |
| E38 | Staging migration, readiness and smoke | The deploy step succeeded in 27 s (20:11:32–20:11:59 UTC). The committed script requires successful PostgreSQL migration and service readiness before it checks the SPA, persisted checkout, stock decrement and disabled administration. Candidate recording, cleanup and artifact upload all passed. Artifact `staging-evidence-1` has ID `15327448592`. |
| E39 | Independent digest and scan verification | Anonymous GHCR requests resolved the SHA-tagged manifests. Fetching each manifest by digest and hashing its bytes matched the registry digest, and both image config revision labels matched the merge SHA. Local Trivy 0.76.2 scans of the merged repository and the two exact GHCR digests each returned **0 HIGH and 0 CRITICAL**. Repository scan started at 20:10:14 UTC, API at 20:11:23 UTC and web at 20:11:27 UTC. The local Trivy database reported an update at 19:07:16 UTC. |
| E40 | Production remains disabled | The [production workflow history](https://github.com/Sulaimon-Ola/SecureFlow/actions/workflows/cd-production.yml) showed zero runs. The manual workflow contains candidate verification and an opt-in approval rehearsal only. It has no production deployment step. |

| Published GHCR image | Verified manifest digest |
| --- | --- |
| `ghcr.io/sulaimon-ola/secureflow-api` | `sha256:17f507f114ac62c3f19da8c49f6ccad7b5fb04c84f89e0246f488bb48de09e1c` |
| `ghcr.io/sulaimon-ola/secureflow-web` | `sha256:f5568912c6f3102b93f232f387ae8480bf6ff5f7ff25713e8ebbecd86ebd4371` |

Durations for individual steps are differences between GitHub's public timestamps, which have one-second resolution. Both artifacts were listed publicly, but signed-out download requests returned 404 and the GitHub API was blocked. Hosted conclusions, step order and artifact names came from the public run and job pages. Individual hosted Playwright results and detailed scanner reports were not downloaded. Phase 5 is complete for merged testing and DevSecOps gates and hosted ephemeral staging.

## Phase 6 observability and KPI evaluation

| ID | Evidence | Verified result |
| --- | --- | --- |
| E41 | [Prometheus target](docs/evidence/screenshots/phase-6-prometheus.png) and [Grafana dashboard](docs/evidence/screenshots/phase-6-grafana.png) | One healthy scrape target. Grafana automatically loaded the data source and six panels. Its data source API executed PromQL. The API exporter had no published port. |
| E42 | [Workload](scripts/performance-workload.mjs) and [transcript](docs/evidence/phase-6.txt) | 900/900 HTTP 200, 30.03 responses/s, 1.82 ms p50, 4.55 ms p95, and zero 5xx or transport errors. Prometheus recorded 1,200 additional successful catalogue requests including warm-up. |
| E43 | [Recovery](scripts/verify-recovery.mjs) | A disposable API stop was detected by readiness in 1.909 s and by scrape state in 1.919 s. Successful traffic returned 4.031 s after stop invocation. One trial. |
| E44 | [Hosted KPI evaluation](docs/kpi-evaluation.md) | Median build step 1 s (n=3). Verified staging 2/2 attempts. Median merge-to-staging lead time 138.5 s (n=2). No comparable manual baseline. |
| E45 | [Automated tests and security](docs/evidence/phase-6.txt) | 29 Vitest tests and seven Playwright tests passed. Both workspaces met thresholds. Application scans had zero HIGH/CRITICAL. Supplementary monitor scans identified two HIGH Prometheus entries and fifteen HIGH Grafana entries, both with zero CRITICAL. |

## Phase 6 pre-merge hosted verification

GitHub reported [PR #4](https://github.com/Sulaimon-Ola/SecureFlow/pull/4) as **open** on 30 November 2026 (Africa/Lagos). Local and remote `main` both pointed to `f654f26220b39d043156ff3d0a1aa37655e0f19a` after a fast-forward-only synchronization. The working tree was clean before this evidence update. The PR head was `5e4a1069e51bfc4a2ce7ecfec9bd1f170ddff77f`. GitHub's `refs/pull/4/merge` points to a temporary test merge and is separate from `main`.

[PR CI #46306758526](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46306758526) passed in **83 s** and published `quality-reports` (artifact ID `15328575791`). The [job page](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46306758526/job/141483775097) shows lint, PostgreSQL migrations, tests and coverage gates, build, Playwright and the Trivy repository gate all passed. Public step timestamps give 3 s for tests and coverage, 5 s for Playwright and 5 s for the repository scan.

The [staging workflow history](https://github.com/Sulaimon-Ola/SecureFlow/actions/workflows/cd-staging.yml) still listed the two prior runs. Phase 6 main CI, GHCR digests, image gate and hosted staging verification remain pending the merge. The optional lab monitoring image findings remain unresolved (two HIGH entries in Prometheus and fifteen HIGH entries in Grafana). The [production workflow](https://github.com/Sulaimon-Ola/SecureFlow/actions/workflows/cd-production.yml) showed zero runs and contains no deployment step.

## Phase 6 final hosted verification

[PR #4](https://github.com/Sulaimon-Ola/SecureFlow/pull/4) merged into `main` at `08187739e7e7935d4c0e7de798277cad51d10c95`. Local `main` was fast-forwarded to the same SHA. The pre-merge evidence above was preserved.

| Hosted run | Verified result |
| --- | --- |
| [Main CI #46324235336](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46324235336) | Passed in **86 s**. Lint, PostgreSQL migrations, tests and workspace coverage, build, Playwright, and the Trivy repository gate all passed. The public job timestamps give 3 s for tests and coverage, 7 s for Playwright, and 5 s for the repository scan. Artifact `quality-reports`, ID `15335232720`. |
| [CD Staging #46324366176](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46324366176) | Triggered automatically by workflow completion for the same SHA and passed in **81 s**. Originating CI verification passed. Image build and publication took 31 s, the Trivy HIGH/CRITICAL gate for both exact digests took 8 s and completed before deployment, and deployment with migration, readiness and smoke checks took 27 s. Candidate recording, disposable cleanup and upload passed. Artifact `staging-evidence-1`, ID `15334879611`. |

| GHCR image | Independently verified manifest digest |
| --- | --- |
| `ghcr.io/sulaimon-ola/secureflow-api` | `sha256:5f22282b6dcc5c79fa86148bcc13db6cfbd27121ccc0e2c8f29f2405680a790a` |
| `ghcr.io/sulaimon-ola/secureflow-web` | `sha256:e982d5bb02f0091295950472e6c8bc4d42268ed5d94b73a99737f93569a06e99` |

Both retrieved manifests matched their hashes and both image revision labels matched the merge SHA. Independent Trivy rescans of these exact GHCR references returned zero HIGH and zero CRITICAL findings. Scope is the application images. The optional lab monitoring images still have two HIGH Prometheus entries and fifteen HIGH Grafana entries. Public job pages confirmed step outcomes and artifact IDs. Signed-out artifact downloads returned HTTP 404, so detailed hosted report contents were unavailable.

Phase 6 hosted verification is complete. The [production workflow](https://github.com/Sulaimon-Ola/SecureFlow/actions/workflows/cd-production.yml) showed zero runs and has no deployment step.

## Phase 7 final verification and academic inventory

| ID | Evidence | Result |
| --- | --- | --- |
| E46 | [Clean-room transcript](docs/evidence/phase-7.txt) | Pinned npm, 29 Vitest tests, seven Playwright tests, per-workspace coverage, lint and build passed. Local and ephemeral staging verified migrations, readiness and checkout. |
| E47 | [Security and runtime evidence](docs/evidence/phase-7.txt) | Repository and both app digests cleared Trivy. Supplementary monitor scans still report two HIGH Prometheus entries and fifteen HIGH Grafana entries. The staging web-only rollback preserved existing orders. |
| E48 | [Observability and KPI results](docs/academic/KPI-SUMMARY.md) | Live 503 metrics, histogram and counter updates, dashboard provisioning and API recovery verified. Hosted build median 1 s (n=4), staging 3/3, and merge-to-staging median 168 s (n=3). |
| E49 | [Hosted inventory](docs/academic/HOSTED-RUNS.md) | PRs #1–#4 and their CI, main CI, staging and controlled demonstrations indexed. Six historical GHCR manifests reverified. Signed-out artifact downloads returned HTTP 404. |
| E50 | [Academic matrix](docs/academic/EVIDENCE-MATRIX.md), [figures](docs/academic/FIGURE-REGISTER.md) and [sources](docs/academic/REFERENCE-SOURCES.md) | Supporting case study sources, diagrams, observed evidence and limitations consolidated. Production deployment remains disabled. |
