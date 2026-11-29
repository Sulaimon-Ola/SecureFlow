# Academic evidence register

Phase 1 is complete locally. The architecture and delivery diagrams describe the intended system. Hosted runs, screenshots, deployments and KPI samples are pending.

| ID | Requirement | Report reference | Evidence and status |
| --- | --- | --- | --- |
| E01 | Monorepo and reproducible installation | Implementation, repository structure | [Local verification transcript](docs/evidence/phase-1.txt), [workspace manifest](package.json), [lockfile](package-lock.json). Verified locally. |
| E02 | Architecture, requirements and technical justification | Design, Figure 1 | [Architecture Mermaid source](docs/diagrams/01-architecture.mmd), [requirements](docs/requirements.md), [decisions](DECISIONS.md), [parse results](docs/evidence/phase-1.txt). Design verified for syntax. |
| E03 | Working application, migrations and input validation | Implementation, functional verification | [Application acceptance criteria](docs/requirements.md#application). Runtime evidence pending Phase 2. |
| E04 | Version control, branching, separate CI and CD, triggers and gates | Delivery, Figure 2 | [Delivery Mermaid source](docs/diagrams/02-delivery.mmd), [parse results](docs/evidence/phase-1.txt). Workflow runs and protection settings pending Phases 3–4. |
| E05 | Containerization and multiple environments | Delivery, environment verification | [Delivery acceptance criteria](docs/requirements.md#delivery-and-verification). Image builds, staging smoke checks and gate evidence pending Phase 4. |
| E06 | Automated tests, coverage and vulnerability checks | Quality and security | [Quality thresholds and scan policy](docs/requirements.md#delivery-and-verification). Test, coverage and scan output pending Phases 3–5. |
| E07 | Monitoring and measurable delivery improvements | Results, KPI evaluation | [Measurement protocol](docs/requirements.md#kpi-protocol). Dashboards, baseline and measured results pending Phase 6. |
| E08 | Reproducible verification and execution evidence | Verification and limitations | [Setup commands](README.md#phase-1-verification) and [Phase 1 transcript](docs/evidence/phase-1.txt). Full-system rerun pending Phase 7. |

Figure numbers and report sections are reference labels for the eventual academic report. Keep implementation instructions and raw evidence here and cite only the relevant figures and results in the 10-page main report.

## Reproduce the diagram check

Run from the repository root. The temporary installation keeps the validator dependencies out of the application lockfile.

```sh
tools_dir=$(mktemp -d)
npm install --prefix "$tools_dir" --cache "$tools_dir/cache" --no-audit --no-fund --ignore-scripts mermaid@11.12.2 jsdom@27.0.1
cp docs/evidence/check-diagrams.mjs "$tools_dir/check.mjs"
node "$tools_dir/check.mjs" docs/diagrams/*.mmd
```
