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
