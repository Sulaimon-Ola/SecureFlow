# Continuous delivery and rollback

[Staging CD](../.github/workflows/cd-staging.yml) listens for completed CI runs. It verifies via GitHub’s API that the source was this repository’s CI workflow for a successful push to `main`, then checks out exactly that commit. The job publishes SHA-tagged API and web images to GHCR and records their manifest digests. Tags help locate builds. Compose deploys the digests, which identify the exact image contents.

Staging jobs share a concurrency group. GitHub permits one running and one pending run per group and can replace an older pending run with a newer one. The staging stack lives on the GitHub-hosted runner for one job. It applies migrations, checks health and runs smoke tests against fictional data. A failed check fails the job. The runner captures build times, digests, deployment output and container status, then removes containers and the staging volume. Only a candidate artifact from a successful staging run can qualify for promotion. A failed deployment can leave published images in GHCR. Image publication alone does not qualify a release.

## Production

[Production promotion verification](../.github/workflows/cd-production.yml) is a separate manual workflow on `main`. It accepts the staging run ID and both digest references. It validates the workflow identity, successful staging result, exact candidate artifact for that run attempt, repository path, and originating CI commit before allowing an approval rehearsal. Artifacts expire after 30 days. An expired or missing artifact blocks verification.

The approval rehearsal job is disabled by default. After explicit authorization, a repository admin can configure **Settings → Environments → production** with required reviewers, prevent self-review, and restrict deployments to `main`, where supported. The admin should verify those rules before setting the repository variable `SECUREFLOW_PRODUCTION_APPROVAL_ENABLED` to `true`. The workflow contains no production deployment action. GitHub plan and administrator access determine whether reviewer protection can be enforced.

## Failure handling and rollback

Inspect the failing step and deployment artifact, identify whether the failure was during image publication, migrations, health or smoke tests, and resolve it through a new PR. Keep the last successful candidate artifact and its two image digests in the release record.

On disposable staging, restore the previous verified `API_IMAGE` and `WEB_IMAGE` pair, then run `docker compose -f compose.yaml -f compose.staging.yaml up -d --no-build --wait`. Rerun readiness and smoke checks against the retained compatible database. Verify the running image IDs and database state. The fixture setup is intended for a fresh database. If the fixture already exists, run `node scripts/staging-smoke.mjs` directly and ensure it has available stock.

Use backward-compatible expand/contract migrations so the old application can run against the newer schema. An image rollback leaves PostgreSQL unchanged. Destructive schema changes require a tested database recovery plan before deployment. Keep production secrets in a dedicated secret manager and use a distinct database identity per environment. The Compose configuration is for single-machine local and ephemeral staging verification. Production infrastructure, high availability and recovery objectives require separate verification.

## References

- [GitHub workflow-run events](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#workflow_run)
- [GitHub Actions environments and approvals](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments)
- [Docker image digests](https://docs.docker.com/dhi/core-concepts/digests/)
- [Compose secrets](https://docs.docker.com/compose/how-tos/use-secrets/)

## Phase 5 image security gate

The staging job scans each published digest with pinned Trivy before invoking Compose. Both reports are retained for findings or scanner failures. A failure prevents deployment and candidate creation. The production verification job also checks both matching scan reports. Phase 4 candidate artifacts predate the scan gate and do not satisfy this check. [DevSecOps policy](devsecops.md)
