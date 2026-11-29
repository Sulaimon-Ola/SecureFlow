# Hosted run and artifact inventory

Public GitHub run pages and PR Checks tabs were read directly. The PR rows identify the branch head shown by the PR rather than the temporary test merge. Run durations are GitHub’s displayed totals.

| Evidence | Run | Revision | Result | Total | Artifact name and ID | Signed-out download |
| --- | --- | --- | --- | ---: | --- | --- |
| PR #1 CI | [46297946896](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46297946896) | `9ab04a3f28789aa6467ea38230bbd359df9f422c` | Success | 40s | `quality-reports` (15324158832) | HTTP 404 |
| PR #2 CI | [46302264658](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46302264658) | `7febcf8772473c310d7ebb81e9c715547f63642f` | Success | 34s | `quality-reports` (15326990057) | HTTP 404 |
| PR #3 CI | [46304572077](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46304572077) | `cc97ae7d0e97b64b148f83a44c74a0f922bb1d2e` | Success | 1m 10s | `quality-reports` (15327681301) | HTTP 404 |
| PR #4 CI | [46306758526](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46306758526) | `5e4a1069e51bfc4a2ce7ecfec9bd1f170ddff77f` | Success | 1m 23s | `quality-reports` (15328575791) | HTTP 404 |
| Controlled CI failure | [46297493441](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46297493441) | `9ae0ba14511e1781c4961e9347368a73f2106cd3` | Failure | 46s | `quality-reports` (15324264518) | HTTP 404 |
| CI recovery | [46297593806](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46297593806) | `bfa09ffa30082b834149dea248a12fc9f7337988` | Success | 38s | `quality-reports` (15324493774) | HTTP 404 |
| Controlled security failure | [46304140592](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46304140592) | `f969ed9daf71792aa1e3d559eab2fe0df7b1c4cf` | Failure | 1m 21s | `quality-reports` (15327151832) | HTTP 404 |
| Security recovery | [46304176264](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46304176264) | `19babb0f9aa01f917d01de4a449105a5f7bf61d0` | Success | 1m 49s | `quality-reports` (15327452078) | HTTP 404 |
| Phase 3 main CI | [46300896132](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46300896132) | `c010818af493c3fa352a58ce0c9eee52925b6381` | Success | 40s | `quality-reports` (15325518186) | HTTP 404 |
| Phase 4 main CI | [46302822197](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46302822197) | `91a86161eedb142d6942815a8a449742db7e53fb` | Success | 38s | `quality-reports` (15326388598) | HTTP 404 |
| Phase 5 main CI | [46304861101](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46304861101) | `f654f26220b39d043156ff3d0a1aa37655e0f19a` | Success | 1m 19s | `quality-reports` (15327253799) | HTTP 404 |
| Phase 6 main CI | [46324235336](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46324235336) | `08187739e7e7935d4c0e7de798277cad51d10c95` | Success | 1m 26s | `quality-reports` (15335232720) | HTTP 404 |
| Phase 4 staging | [46302883564](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46302883564) | `91a86161eedb142d6942815a8a449742db7e53fb` | Success | 1m 7s | `staging-evidence-1` (15327205071) | HTTP 404 |
| Phase 5 staging | [46304993746](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46304993746) | `f654f26220b39d043156ff3d0a1aa37655e0f19a` | Success | 1m 33s | `staging-evidence-1` (15327448592) | HTTP 404 |
| Phase 6 staging | [46324366176](https://github.com/Sulaimon-Ola/SecureFlow/actions/runs/46324366176) | `08187739e7e7935d4c0e7de798277cad51d10c95` | Success | 1m 21s | `staging-evidence-1` (15334879611) | HTTP 404 |

The signed-out checks could not retrieve artifact content. This inventory preserves the publicly reported metadata. The local transcript records directly executed tests and scans. The [Phase 6 hosted evidence](../../EVIDENCE.md#phase-6-final-hosted-verification) and [final transcript](../evidence/phase-7.txt) document security gate order and verified GHCR manifest identities.
