# Technical decisions

Phase 1 defines the design. Implementation evidence is tracked in [EVIDENCE.md](EVIDENCE.md).

| Decision | Selection and trade-off |
| --- | --- |
| Repository and branching | npm workspaces give both applications a shared lockfile and atomic changes in one GitHub PR. Separate repositories offer independent release cadence at the cost of cross-repository changes. Short-lived branches off main reduce merge overhead compared with GitFlow. Staging and production represent deployment targets. |
| Frontend | React and Vite suit a small interactive SPA and have a simple build and fast local feedback. Next.js adds server rendering and framework conventions that the catalog does not require. |
| API | Express offers straightforward routing and middleware with low setup cost. NestJS offers more conventions and dependency injection but adds structure beyond this API's size. Express requires deliberate validation and centralized error handling. |
| Database | PostgreSQL provides transaction isolation, row locks and integrity constraints for stock and order consistency. SQLite simplifies installation but models concurrent writes differently. Versioned SQL migrations keep schema changes reviewable and require migration sequencing and testing. |
| CI and CD | GitHub Actions integrates PR checks and Environment approvals with the repository. Jenkins offers more runner customization and requires maintaining a controller and integrations. Separate CI, staging CD and production workflows make privileges, triggers and promotion auditable. |
| Containers | Docker multi-stage builds and Compose provide repeatable packaging and small single-host environments. Kubernetes adds orchestration and resilience at greater setup cost. Compose staging demonstrates the deployment sequence with single-host availability. |
| Tests | Vitest shares tooling with Vite, Supertest exercises the real Express HTTP stack, and Playwright covers browser journeys. Jest and Cypress are viable alternatives. Separating test layers makes business-logic, HTTP and browser failures easier to identify and keeps browser runs focused. |
| Vulnerability scanning | Trivy checks dependency and image findings through one scanner. npm audit covers npm dependencies while a separate scanner would be needed for OS packages. Scanner database updates can change results for an unchanged commit, so retain scan timestamps and reports. |
| Observability | Prometheus and Grafana provide queryable metrics and dashboards with self-hosted tooling. Hosted APM offers managed retention and tracing but adds an external account and integration. Normalized route labels keep time-series cardinality bounded. |

## Phase 2 implementation decisions

- Use server-side Zod schemas and parameterized `pg` queries. An ORM could simplify CRUD mapping, while explicit SQL makes the order transaction, row locks and migration ordering visible for review.
- Use a development-only administrator bearer token and disable mutation routes in production. Full account management or an identity provider would support user-level auditing and token rotation at greater scope. Order lookups use unguessable references and expose only fictional line items, totals and status.
- Increment the product revision as inventory changes so stale administration forms cannot restore sold stock. Archive products to keep their order history. Use a fixed EUR currency and persist name and price snapshots at checkout.
- Vite proxies browser requests to the API locally. Same-origin requests simplify browser configuration. Explicit CORS is available for a separate trusted origin when needed.

## Phase 3 implementation decisions

- Git supports offline commits and lightweight local branches. SVN's centralized model can simplify a single authoritative history but requires server coordination for more operations. Git fits short-lived branches and GitHub review. [Git documentation](https://git-scm.com/book/en/v2/Getting-Started-About-Version-Control)
- GitHub Actions ties hosted runners, PR checks and artifacts to the repository. Jenkins offers infrastructure and plugin control with a controller to maintain. GitLab CI/CD offers integrated merge-request pipelines, which are strongest when the repository is hosted on GitLab. GitHub Actions keeps this project on one hosting platform. [GitHub Actions](https://docs.github.com/en/actions) · [Jenkins Pipeline](https://www.jenkins.io/doc/book/pipeline/) · [GitLab CI/CD](https://docs.gitlab.com/ci/)
- Pull requests create a review record and allow repository rules to require the same test and coverage gates on proposed changes. CI runs with read-only repository permissions. A separate CD workflow can grant deployment permissions to the release path and enforce environment approvals. [GitHub Events](https://docs.github.com/en/actions/writing-workflows/choosing-when-your-workflow-runs/events-that-trigger-workflows) · [Deployment environments](https://docs.github.com/en/actions/deployment/targeting-different-environments/managing-environments-for-deployment)

## Phase 4 implementation decisions

Docker Engine uses a client and daemon, with BuildKit and the Compose plugin for builds and multi-container applications. Docker also supports rootless operation, which runs the daemon and containers in a user namespace. Podman uses a daemonless model for normal CLI operations, supports rootless containers, and exposes an API service for clients that need one. Both build and run OCI images. Podman’s Compose command delegates to an external provider, so Compose behavior depends in part on that provider. [Docker Engine](https://docs.docker.com/engine/) · [Docker rootless mode](https://docs.docker.com/engine/security/rootless/) · [Podman Compose](https://docs.podman.io/en/latest/markdown/podman-compose.1.html)

Docker was selected because the project already uses Docker on the GitHub Ubuntu runner and the case study exercises Compose service dependencies and BuildKit. Using the same tool locally and in CI reduces compatibility combinations to maintain. Docker’s broad tooling ecosystem supports reproducible handoff. Podman remains a reasonable alternative for a daemonless or rootless-first Linux deployment, subject to verifying the selected Compose provider. SecureFlow’s app containers run as non-root even when the host Docker daemon runs with privileges. [GitHub runner images](https://github.com/actions/runner-images) · [Podman documentation](https://docs.podman.io/en/latest/)

Build and deployment permissions stay separate from CI. Staging uses a successful, exact-SHA CI run as its source, deploys immutable registry references, and qualifies a candidate only after health and smoke checks. This verifies single-runner delivery with disposable data. An enduring staging host would add infrastructure, credentials, and operational maintenance.

## Phase 5 implementation decisions

- Playwright runs end-to-end against the built storefront and real API rather than replacing Vitest or Supertest. The suites cover different failure boundaries, and Playwright collects a trace when a browser journey fails. See the [testing strategy](docs/testing-strategy.md) for alternatives and references.
- Trivy provides dependency and image scanning with one severity policy. Images are published by commit and scanned by digest, making the scan input identical to the staging input. See the [DevSecOps policy](docs/devsecops.md) for trade-offs, requirements and limitations.
- The API runtime copies a pinned Node filesystem without the npm, Yarn and Corepack toolchains. The web runtime uses the pinned slim Nginx variant, which omits the unused module dependency that carried libxml2 findings. Package managers remain useful in the build stages. Rebuilding and retesting both runtime images verifies that the removed files are unnecessary to the application.

## Phase 6 implementation decisions

- Prometheus pulls application and process metrics using a dedicated private API listener. PromQL supports rate and histogram calculations without a custom measurement backend. Local time-series storage is inexpensive to operate for a short exercise, but operators must maintain retention, storage, and upgrades. Long-term retention would need remote storage or a managed backend. [Prometheus storage](https://prometheus.io/docs/prometheus/latest/storage/)
- Grafana persists its local configuration and loads the data source and dashboard from version-controlled files. It supports alerting, but this phase verifies detection through readiness and scrape queries. Routed alerts would require rules, contact points and delivery tests. [Grafana alerting](https://grafana.com/docs/grafana/latest/alerting/)
- Managed options such as Grafana Cloud can reduce upgrade, storage and alerting maintenance. They add external accounts, data transfer, quota or usage costs, and service dependency. The loopback Compose overlay is suitable for SecureFlow's disposable measurements. It does not demonstrate multi-host availability, long-term retention, tracing or production reliability. [Grafana Cloud pricing](https://grafana.com/pricing/)
