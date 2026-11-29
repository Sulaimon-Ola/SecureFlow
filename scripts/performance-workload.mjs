import { performance } from 'node:perf_hooks'
import { setTimeout as delay } from 'node:timers/promises'

const target = new URL(process.argv[2] ?? 'http://127.0.0.1:8089/api/products')
if (target.protocol !== 'http:' || target.hostname !== '127.0.0.1' ||
    target.pathname !== '/api/products' || target.username || target.password ||
    target.search || target.hash || !['8088', '8089'].includes(target.port)) {
  throw new Error('Use the loopback SecureFlow local or staging catalogue endpoint')
}

const concurrency = 6
const requestsPerSecond = 30
const warmupSeconds = 10
const measurementSeconds = 30

async function run(seconds) {
  const requests = seconds * requestsPerSecond
  const durations = []
  const statuses = {}
  let networkErrors = 0
  let next = 0
  const started = performance.now()
  await Promise.all(Array.from({ length: concurrency }, async () => {
    for (let index = next++; index < requests; index = next++) {
      const wait = started + index * 1000 / requestsPerSecond - performance.now()
      if (wait > 0) await delay(wait)
      const before = performance.now()
      try {
        const response = await fetch(target, { signal: AbortSignal.timeout(4000) })
        await response.arrayBuffer()
        statuses[response.status] = (statuses[response.status] ?? 0) + 1
        durations.push(performance.now() - before)
      } catch {
        networkErrors++
      }
    }
  }))
  const elapsed = (performance.now() - started) / 1000
  durations.sort((a, b) => a - b)
  const percentile = quantile => durations.length === 0
    ? null
    : Number(durations[Math.ceil(quantile * durations.length) - 1].toFixed(2))
  const serverErrors = Object.entries(statuses)
    .filter(([status]) => Number(status) >= 500 && Number(status) < 600)
    .reduce((sum, [, count]) => sum + count, 0)
  return {
    requests, responses: durations.length, statuses, networkErrors,
    elapsedSeconds: Number(elapsed.toFixed(3)),
    responsesPerSecond: Number((durations.length / elapsed).toFixed(2)),
    p50Ms: percentile(0.50), p95Ms: percentile(0.95), serverErrors,
    http5xxPercent: durations.length === 0 ? null : Number((100 * serverErrors / durations.length).toFixed(2))
  }
}

const startedUtc = new Date().toISOString()
const warmup = await run(warmupSeconds)
const measurement = await run(measurementSeconds)
console.log(JSON.stringify({
  target: target.href, startedUtc, concurrency, requestsPerSecond, warmupSeconds, measurementSeconds,
  warmup, measurement
}, null, 2))
if (measurement.networkErrors || measurement.statuses[200] !== measurement.requests) process.exitCode = 1
