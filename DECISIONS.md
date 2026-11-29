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
