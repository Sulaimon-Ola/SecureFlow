import { execFile } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { promisify } from 'node:util'

if (process.argv[2] !== '--confirm-disposable') {
  throw new Error('Run only against the disposable secureflow-observe project with --confirm-disposable')
}
const exec = promisify(execFile)
const compose = [
  'compose', '-p', 'secureflow-observe', '-f', 'compose.yaml',
  '-f', 'compose.staging.yaml', '-f', 'compose.monitoring.yaml'
]
const frontend = 'http://127.0.0.1:8089'
const prometheus = 'http://127.0.0.1:9090'
const timestamp = () => new Date().toISOString()

async function responseOk(path) {
  try {
    return (await fetch(frontend + path, { signal: AbortSignal.timeout(1500) })).ok
  } catch {
    return false
  }
}

async function scrapeUp() {
  const query = new URL('/api/v1/query', prometheus)
  query.searchParams.set('query', 'up{job="secureflow-api"}')
  const response = await fetch(query, { signal: AbortSignal.timeout(1500) })
  const data = await response.json()
  const values = data.data?.result
  return values?.length === 1 ? Number(values[0].value[1]) : undefined
}

async function until(check) {
  const deadline = Date.now() + 30000
  while (Date.now() < deadline) {
    if (await check()) return timestamp()
    await delay(500)
  }
  throw new Error('Timed out waiting for the expected monitoring state')
}

const id = (await exec('docker', [...compose, 'ps', '-q', 'api'])).stdout.trim()
if (!id || !await responseOk('/api/ready') || await scrapeUp() !== 1) {
  throw new Error('Start the healthy monitored disposable project first')
}

const event = { failureInjectionUtc: timestamp() }
try {
  await exec('docker', [...compose, 'stop', 'api'])
  event.readinessFailureUtc = await until(async () => !await responseOk('/api/ready'))
  event.scrapeFailureUtc = await until(async () => await scrapeUp() === 0)
} finally {
  event.recoveryStartUtc = timestamp()
  await exec('docker', [...compose, 'start', 'api'])
}
event.requestRecoveryUtc = await until(async () =>
  await responseOk('/api/ready') && await responseOk('/api/products'))
event.scrapeRecoveryUtc = await until(async () => await scrapeUp() === 1)

const secondsBetween = (from, to) => (Date.parse(event[to]) - Date.parse(event[from])) / 1000
console.log(JSON.stringify({
  project: 'secureflow-observe', ...event,
  readinessDetectionSeconds: secondsBetween('failureInjectionUtc', 'readinessFailureUtc'),
  scrapeDetectionSeconds: secondsBetween('failureInjectionUtc', 'scrapeFailureUtc'),
  restartToRequestRecoverySeconds: secondsBetween('recoveryStartUtc', 'requestRecoveryUtc'),
  outageToRequestRecoverySeconds: secondsBetween('failureInjectionUtc', 'requestRecoveryUtc')
}, null, 2))
