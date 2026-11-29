import request from 'supertest'
import { expect, it, vi } from 'vitest'
import { createApp } from '../src/app.js'
import { loadConfig } from '../src/config.js'
import { createMetrics, createMetricsServer } from '../src/metrics.js'

it('collects response counts, duration and process metrics with bounded labels', async () => {
  const pool = { query: vi.fn().mockResolvedValue({ rows: [] }) }
  const metrics = createMetrics(pool)
  const api = request(createApp(pool, { metrics }))
  for (const id of [1234, 5678]) {
    await api.get('/api/products/' + id + '?search=fixture-private-value').expect(404)
  }
  await api.get('/another/private/1234').expect(404)
  await api.trace('/unexpected').expect(404)
  await api.get('/api/health').expect(200)
  await api.get('/metrics').expect(404)

  const exporter = request(createMetricsServer(metrics.registry))
  const { text } = await exporter.get('/metrics').expect(200)
  expect(text).toContain('secureflow_http_requests_total{route="/api/products/:id",method="GET",status_class="4xx"} 2')
  expect(text).toContain('secureflow_http_request_duration_seconds_count{route="/api/products/:id",method="GET",status_class="4xx"} 2')
  expect(text).toContain('route="unmatched",method="OTHER",status_class="4xx"')
  expect(text).toMatch(/^process_resident_memory_bytes \d+/m)
  expect(text).toMatch(/^secureflow_ready 1$/m)
  expect(text).not.toMatch(/fixture-private-value|\/another\/private|\/api\/products\/(1234|5678)/)
  await exporter.get('/other').expect(404)
  await exporter.post('/metrics').expect(404)
})

it('reports readiness and 5xx from the same PostgreSQL check as the API', async () => {
  const pool = { query: vi.fn().mockRejectedValue(new Error('database unreachable')) }
  const metrics = createMetrics(pool)
  await request(createApp(pool, { metrics })).get('/api/ready').expect(503)
  const { text } = await request(createMetricsServer(metrics.registry)).get('/metrics').expect(200)
  expect(text).toMatch(/^secureflow_ready 0$/m)
  expect(text).toContain('secureflow_http_requests_total{route="/api/ready",method="GET",status_class="5xx"} 1')
})

it('returns 503 if the registry cannot produce a scrape', async () => {
  const registry = { metrics: vi.fn().mockRejectedValue(new Error('collector failed')) }
  await request(createMetricsServer(registry)).get('/metrics').expect(503)
})

it('configures a separate optional metrics port', () => {
  const env = { DATABASE_URL: 'test' }
  expect(loadConfig(env).metricsPort).toBeUndefined()
  expect(loadConfig({ ...env, METRICS_PORT: '9464' }).metricsPort).toBe(9464)
  for (const port of ['3000', '0', '65536', 'invalid']) {
    expect(() => loadConfig({ ...env, METRICS_PORT: port })).toThrow('METRICS_PORT')
  }
})
