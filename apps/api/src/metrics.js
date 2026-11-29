import { createServer } from 'node:http'
import { Counter, Gauge, Histogram, Registry, collectDefaultMetrics } from '@prometheus-io/client'
import { checkReadiness } from './readiness.js'

const methods = new Set(['GET', 'POST', 'PUT', 'DELETE', 'HEAD', 'OPTIONS'])
const routes = new Set([
  '/api/health', '/api/ready', '/api/products', '/api/products/:id', '/api/orders', '/api/orders/:id'
])
const labelNames = ['method', 'route', 'status_class']

export function createMetrics(pool) {
  const registry = new Registry()
  collectDefaultMetrics({ register: registry })
  const requests = new Counter({
    name: 'secureflow_http_requests_total',
    help: 'Completed HTTP responses by normalized route, method and status class',
    labelNames,
    registers: [registry]
  })
  const duration = new Histogram({
    name: 'secureflow_http_request_duration_seconds',
    help: 'Duration of completed HTTP responses in seconds',
    labelNames,
    buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
    registers: [registry]
  })
  new Gauge({
    name: 'secureflow_ready',
    help: 'One when PostgreSQL is reachable and required application tables exist',
    registers: [registry],
    async collect() {
      this.set(Number(await checkReadiness(pool)))
    }
  })

  return {
    registry,
    observe(req, res, next) {
      const start = process.hrtime.bigint()
      res.once('finish', () => {
        const route = req.route?.path
        const labels = {
          route: routes.has(route) ? route : 'unmatched',
          method: methods.has(req.method) ? req.method : 'OTHER',
          status_class: Math.floor(res.statusCode / 100) + 'xx'
        }
        requests.inc(labels)
        duration.observe(labels, Number(process.hrtime.bigint() - start) / 1e9)
      })
      next()
    }
  }
}

export function createMetricsServer(registry) {
  return createServer(async (req, res) => {
    if (req.method !== 'GET' || req.url !== '/metrics') {
      res.writeHead(404).end()
      return
    }
    try {
      const payload = await registry.metrics()
      res.writeHead(200, { 'Content-Type': registry.contentType }).end(payload)
    } catch {
      res.writeHead(503).end()
    }
  })
}
