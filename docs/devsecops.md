# DevSecOps policy

CI scans the repository with Trivy, including the npm lockfile and development dependencies. The staging job scans both exact GHCR digests after publication and before deployment. Publication makes images available for inspection. A successful image scan and staging smoke run qualify them for promotion. The production candidate verifier also requires matching scan reports for both digests, and production deployment remains disabled.

Trivy is pinned to v0.76.2 and installed from the official Linux x86-64 release with a pinned SHA-256. The vulnerability database is refreshed from its official GHCR repository. Reports include JSON, a text table, diagnostics, scanner version, database update time, UTC scan time and target. A scanner execution error or invalid report fails the gate. Every HIGH or CRITICAL finding fails the gate, including findings without a fix. No ignore file is used. Report counts reflect the database snapshot and may change for the same digest.

```sh
tools_dir=$(mktemp -d)
bash scripts/install-trivy.sh "$tools_dir"
export TRIVY_BIN="$tools_dir/trivy"
export TRIVY_CACHE_DIR="$tools_dir/cache"
bash scripts/security-scan.sh fs . test-results/security/repository
bash scripts/security-scan.sh image "$API_IMAGE" test-results/security/api
bash scripts/security-scan.sh image "$WEB_IMAGE" test-results/security/web
```

Set the two image variables to repository-qualified immutable digests. For a private registry, sign in via Docker with a scoped token supplied securely. The image scans read registry manifests by digest. CI retains reports when the workflow reaches the scan steps, including findings and scanner errors. Do not use real credentials in fixtures or retain private scan reports in public repositories.

## Review and remediation

Use package path and version evidence to identify whether the finding comes from the lockfile, OS packages or tools bundled in the runtime image. Prefer a supported update or genuine removal of an unused component. Rebuild, scan both digests, and rerun startup and smoke checks. The Phase 4 images provide real controlled failure inputs. The validation experiment reads the published digests and stops progression without modifying or running them.

| Area | Current control and limitation |
| --- | --- |
| Secrets and authorization | Compose reads database passwords from mounted files. Product mutations require a local development token and are disabled in production mode. This token has no user identity, auditing or rotation service. |
| Containers | API and web run as non-root with dropped capabilities, no-new-privileges and read-only roots. Nginx gets writable temporary space. PostgreSQL requires persistent writable storage. Docker daemon access remains privileged infrastructure access. |
| Database and environment separation | Only the frontend binds a loopback host port. PostgreSQL stays on a private network and the application uses a non-superuser role. Local and staging use distinct projects and disposable staging data. |
| API inputs | Server-side schemas validate payloads and SQL uses parameters. An opaque order ID grants access to its fictional order. A production service would need account-level authorization and abuse controls. |
| Dependencies and provenance | npm lockfile installation, pinned scanner and base images, CI provenance checks and digest-only staging reduce drift. The case study does not yet enforce signed attestations, a secret scanner, or a configuration scanner. Vulnerability detection depends on advisory coverage and is not a substitute for review. |

Trivy scans npm dependencies and container packages with one policy. npm audit focuses on npm dependencies. Grype also scans image and filesystem package inventories. Check the scope of either tool against required ecosystems and advisory sources before replacing this gate. [Trivy vulnerability scanner](https://trivy.dev/docs/latest/guide/scanner/vulnerability/) · [npm audit](https://docs.npmjs.com/cli/commands/npm-audit) · [Grype](https://oss.anchore.com/docs/overview/grype/)
