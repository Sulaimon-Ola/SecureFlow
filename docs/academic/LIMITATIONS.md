# Limitations and scope

- SecureFlow is a fictional business. Tests and controlled experiments use fictional products and transactions.
- GitHub staging is an ephemeral runner stack. It establishes repeatability of a deployment and smoke tests. It provides no production hosting or operating history.
- Production deployment is disabled. Approval enforcement has not been tested. The local rollback rehearsal does not verify production disaster recovery or database restoration.
- Administration uses a local development bearer token, disabled for mutations in staging and production mode. Accounts, independent identities, rotation and audit controls would require additional design.
- Main requires pull requests and passing CI and blocks force pushes and deletion. The ruleset observed at verification did not require independent approval or an up-to-date branch.
- The optional monitoring images have documented unresolved HIGH findings. Keep the overlay in the disposable loopback lab. The application Trivy gate covers the lockfile and the two application images. Its result depends on the vulnerability database snapshot and scanner coverage.
- There is no comparable manual deployment baseline. The short CI and staging series cannot establish improvement, sustained delivery frequency or production reliability.
- The workload uses a small local catalogue fixture. The recovery experiments interrupt one disposable API and measure observable timestamps. They do not establish population-wide MTTD or MTTR.
- No production availability target, SLA or operational SLO is established. Monitoring is limited to metrics and dashboards, without delivery-tested alerts, distributed tracing or long-term retention.
- Hosted evidence uses published run and job pages. Artifacts have finite retention and downloads require authorized access where HTTP 404 or proxy denial is observed. Detailed hosted logs and artifact contents must be distinguished from directly executed local checks.
