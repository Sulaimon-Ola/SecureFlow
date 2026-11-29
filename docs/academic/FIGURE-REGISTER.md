# Figure register

Use only the figures needed for the case study's ten-page main content. Screenshots below came from actual runs. Existing screenshots remain in their original paths.

| Figure | Source | Suggested caption and relevance |
| --- | --- | --- |
| 1 | [Architecture SVG](figures/01-architecture.svg), [Mermaid source](../diagrams/01-architecture.mmd) | SecureFlow application and optional observability topology. Explains the private metrics path and order storage. |
| 2 | [Delivery SVG](figures/02-delivery.svg), [Mermaid source](../diagrams/02-delivery.mmd) | Independent CI and staging CD with a pre-deployment digest gate and disabled production delivery. |
| 3–4 | [CI failure](../evidence/screenshots/phase-3-ci-failure.png), [CI recovery](../evidence/screenshots/phase-3-ci-recovery.png) | A controlled failing test blocked the build. A corrected run passed. |
| 5 | [Running staging catalogue](../evidence/screenshots/phase-4-staging.png) | Fictional products served by the containerized staging application. |
| 6 | [Playwright checkout](../evidence/screenshots/phase-5-checkout.png) | A persisted fictional order after browser reload. |
| 7–8 | [Security failure](../evidence/screenshots/phase-5-security-failure.png), [Security recovery](../evidence/screenshots/phase-5-security-recovery.png) | Scanning the old image blocked progression. Removing the demonstration input restored green CI. |
| 9 | [Prometheus targets](../evidence/screenshots/phase-6-prometheus.png) | Healthy scrape of the private API metrics endpoint. |
| 10 | [Grafana dashboard](../evidence/screenshots/phase-6-grafana.png) | Request, error, latency, availability and resource metrics during a local workload. |

The delivery diagrams describe configuration and control flow. The [evidence matrix](EVIDENCE-MATRIX.md) identifies executed checks and remaining gaps at each boundary.
