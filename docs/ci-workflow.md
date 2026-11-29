# Git workflow and continuous integration

Start each change from current `main` and create a short-lived `feature/<topic>`, `fix/<topic>`, or `docs/<topic>` branch. Push that branch, open a pull request against `main`, describe the change and link its verification evidence. Ask a reviewer to check the diff and the **Quality gates** status. Merge after approval and passing required checks. Use a new PR to revert a merged change when needed. Phase 3 uses `feature/phase-3-ci`.

## CI pipeline

[CI](../.github/workflows/ci.yml) triggers on pull requests targeting `main`, pushes to `main`, and manual dispatch. GitHub requires the workflow on the default branch before enabling manual dispatch. The **Quality gates** job runs on an Ubuntu 24.04 GitHub-hosted runner with read-only repository permission. It uses the Node and npm pins in `.nvmrc` and `package.json`, installs from the lockfile, and lints the checkout. The workflow pins actions to verified release commit SHAs.

PostgreSQL 17 runs as a job-local service with a readiness probe and an ephemeral fixture password. The workflow applies migrations twice to the application database. Supertest uses a separate database and creates isolated schemas. The coverage command runs unit, frontend and PostgreSQL integration tests. Vitest enforces 80% lines, statements and functions and 75% branches independently for each application, with the runtime source and API entry points included. A failed test or threshold stops the build and fails the job.

The workflow uploads JUnit, test and coverage output, migration logs and build output when those steps produced files. The build log and run summary report the build command's wall time in milliseconds. Keep the run URL and SHA alongside measurements because runner image, caching and code changes affect timing. This workflow validates source and build outputs. Separate delivery workflows will handle images, staging and production permissions.

## Main branch protection

From a repository administrator account, open **Settings → Rules → Rulesets → New branch ruleset**. Set enforcement to **Active**, target the default branch, restrict deletions, block force pushes, and require a pull request with at least one approval and passing status checks before merging. Select the exact check reported by the first PR run for the **Quality gates** job, confirm it comes from GitHub Actions, and require the branch to be up to date before merge. Keep the bypass list empty unless a documented emergency policy requires one. The classic **Settings → Branches → Add branch protection rule** flow can apply equivalent controls to `main` where rulesets are unavailable. Verify the resulting rule and effective branch protections in GitHub before claiming enforcement.

This Codex task can reach the public repository pages and fetch refs. Its GitHub CLI credential was rejected and the proxy denied the API hostname. Administrator access, effective protection and PR creation through the API remain unverified. See the [evidence register](../EVIDENCE.md) for observed results.

## References

- [Git branching workflows](https://git-scm.com/book/en/v2/Git-Branching-Branching-Workflows)
- [GitHub pull requests](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/about-pull-requests)
- [GitHub Actions workflow syntax](https://docs.github.com/en/actions/writing-workflows/workflow-syntax-for-github-actions)
- [GitHub rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)
- [Vitest coverage thresholds](https://vitest.dev/config/coverage#coverage-thresholds)

## Failure and recovery demonstration

The temporary evidence branch `feature/phase-3-ci-gate-demo` added a push trigger for itself and one failing test. The [failure run](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46297493441) failed the test gate, skipped the build, and uploaded reports. The follow-up commit removed the failing test. The [recovery run](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46297593806) then passed the same job, including build and artifact upload. The feature branch keeps the original trigger filters and application tests.

[Open the compare page](https://github.com/Sulaimon-Ola/SecureFlow/compare/main...feature/phase-3-ci?expand=1) to create the feature PR from an authorized GitHub session. The evidence branch has a scoped trigger so it could demonstrate hosted CI while feature PR creation was blocked, and should stay separate from the PR.

## Phase 5 browser and vulnerability gates

The protected **Quality gates** job also starts Chromium against the built frontend and disposable PostgreSQL data. It then runs the pinned Trivy repository scan. Failed browser tests or scan findings fail the same job. Reports are uploaded after failures where they were generated. See the [testing strategy](testing-strategy.md) and [DevSecOps policy](devsecops.md).
