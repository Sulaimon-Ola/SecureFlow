# DevOps KPI evaluation

The hosted window begins with the Phase 3 merge on 29 November 2026 at 19:26:15 UTC and ends with the Phase 5 staging verification at 20:11:59 UTC. The local tests and experiments were performed on the Phase 6 branch. These measurements describe the case study. There is no comparable manual baseline from which to estimate improvement.

## Hosted CI build duration

Use the last and first timestamps of **Build production assets** in each successful main-branch CI job, then take the median. All samples use the same `npm run build` command on GitHub-hosted `ubuntu-24.04` runners. npm caching was configured. Cache hits and finer-grained build times were unavailable in the signed-out logs.

| Merge SHA | Hosted CI | Build step interval, UTC | Duration |
| --- | --- | --- | ---: |
| `c010818af493c3fa352a58ce0c9eee52925b6381` | [46300896132](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46300896132/job/141465309075) | 19:26:52–19:26:53 | 1 s |
| `91a86161eedb142d6942815a8a449742db7e53fb` | [46302822197](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46302822197/job/141471371422) | 19:47:41–19:47:42 | 1 s |
| `f654f26220b39d043156ff3d0a1aa37655e0f19a` | [46304861101](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46304861101/job/141477774752) | 20:09:43–20:09:44 | 1 s |

**Observed median 1 s, n=3.** The project sets no build time threshold. GitHub's public timestamps are rounded to seconds. This is individual step time rather than total CI runtime, which also includes setup, installation, tests and scanning.

## Staging success and change lead time

The [visible staging workflow history](https://github.com/Sulaimon-Ola/SecureFlow/actions/workflows/cd-staging.yml) contained two runs in the window. Both reached the deploy step on their first attempt and passed migration, readiness and smoke checks. The public pages showed zero failed attempts, retries, skipped runs or cancellations. A retried job that reaches deployment would count as another attempt. Skips and cancellations before the deploy step belong outside the denominator.

| Merge | Staging run | Main merge UTC | Smoke step completed UTC | Lead time | Deploy step |
| --- | --- | --- | --- | ---: | ---: |
| Phase 4 `91a8616` | [46302883564](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46302883564/job/141471563474) | 19:47:07 | 19:48:52 | 105 s | 21 s |
| Phase 5 `f654f26` | [46304993746](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46304993746/job/141478187756) | 20:09:07 | 20:11:59 | 172 s | 27 s |

Read the merge timestamps with `git show -s --format=%cI <merge-sha>`, convert to UTC and subtract from the deploy step completion timestamp. **Median lead time 138.5 s, n=2.** There is no prior numerical target. It includes CI, queue time and staging work. It measures merge-to-staging rather than commit-to-production delivery.

**Staging success 2 ÷ 2 × 100 = 100%.** The classroom verification target is all attempted staging deployments smoke-tested successfully. Two short-lived runner deployments provide no evidence about production availability or a stable success rate.

## Coverage, performance and recovery

| Measurement | Target or evaluation criterion | Observed | Method and sample |
| --- | --- | --- | --- |
| API coverage | 80% lines, statements and functions and 75% branches | 91.10% lines, 91.04% statements, 90.48% functions, 93.81% branches | One local Vitest coverage run, aggregating covered and total elements per workspace, including entry points. |
| Web coverage | Same as API | 99.19% lines, 97.35% statements, 98.28% functions, 89.61% branches | Same run. Coverage is a test signal rather than proof of correctness. |
| Catalogue responses | Approximately 30 responses/s at offered load with zero 5xx and transport failures | 900/900 HTTP 200, 30.03 responses/s, zero 5xx and transport errors | 900 measured requests over 29.968 s, one local run. |
| Client latency | Measure p50 and p95. The project has no latency SLO. | p50 1.82 ms, p95 4.55 ms | Nearest rank across 900 completed responses. |
| Recovery | Detect the failure and restore successful requests | Readiness detected in 1.909 s, scrape in 1.919 s, successful requests restored in 4.031 s from stop invocation | One local, disposable API stop and restart. The interval from restart to successful requests was 2.112 s. |

The [workload script](../scripts/performance-workload.mjs) targets `GET http://127.0.0.1:8089/api/products` through Nginx on disposable staging. It uses one seeded fictional product, a 10 s warm-up of 300 requests and a 30 s measured period of 900 scheduled requests with six workers and 30 requests/s offered load. It classifies HTTP status codes and counts transport failures separately. Throughput divides completed responses by elapsed client time. The HTTP 5xx rate divides 5xx responses by all received responses.

The experiment ran on a managed Linux x86-64 cloud worker with five visible AMD EPYC 9V74 CPUs and about 35.7 GB of Docker-visible RAM, using Node 24.22.3 and Docker 29.9.2. The API, database and load client shared infrastructure. This exercises a small read-only fixture over loopback and does not measure production capacity, external network latency or saturation. Prometheus’s histogram p95 is a bucket estimate of server handling time. It uses a different window and measurement boundary from the client percentile.

The [recovery script](../scripts/verify-recovery.mjs) starts timing immediately before stopping the API, checks the storefront and Prometheus every 500 ms, then restarts the API and verifies readiness and a catalogue request. Prometheus samples every five seconds. Measured UTC timestamps are in the [transcript](evidence/phase-6.txt). The detection and recovery observations illustrate inputs to MTTD and MTTR. They do not estimate either mean from a population of incidents. The experiment does not exercise production, database failover, or alert notification delivery.

[GitHub Actions workflow logs](https://docs.github.com/en/actions/monitoring-and-troubleshooting-workflows/monitoring-workflows/using-workflow-run-logs) · [DORA delivery metrics](https://dora.dev/guides/dora-metrics-four-keys/)

## Final verification supplement

The [Phase 7 KPI summary](academic/KPI-SUMMARY.md) extends the hosted sample through the Phase 6 merge and includes a new clean-room workload, coverage run and recovery trial. The original Phase 6 results above remain as historical evidence.
