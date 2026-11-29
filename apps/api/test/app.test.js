import { randomUUID } from 'node:crypto'
import pg from 'pg'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp } from '../src/app.js'
import { migrate } from '../src/migrations.js'

const token = 'fixture-only-token-for-supertest'
const authorization = `Bearer ${token}`
const product = { name: 'Trail mug', description: 'Steel travel mug', priceCents: 1200, stock: 3 }

describe('PostgreSQL API', () => {
  const schema = `sf_test_${randomUUID().replaceAll('-', '')}`
  let root
  let pool
  let app

  beforeAll(async () => {
    if (!process.env.TEST_DATABASE_URL) throw new Error('Set TEST_DATABASE_URL to a disposable PostgreSQL database')
    root = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL })
    await root.query(`CREATE SCHEMA ${schema}`)
    pool = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL, options: `-c search_path=${schema}` })
    const report = vi.fn()
    await migrate(pool, report)
    await migrate(pool, report)
    expect(report.mock.calls).toEqual([['Applied: 001_catalog_orders.sql'], ['Database schema is up to date']])
    app = request(createApp(pool, { adminToken: token, adminEnabled: true, webOrigin: 'http://localhost:5173' }))
  })

  beforeEach(async () => {
    await pool.query('TRUNCATE order_lines, orders, products RESTART IDENTITY')
  })

  afterAll(async () => {
    if (pool) await pool.end()
    if (root) {
      await root.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`)
      await root.end()
    }
  })

  const create = values => app.post('/api/products').set('Authorization', authorization).send({ ...product, ...values }).expect(201)
  const order = (items, key = randomUUID()) => app.post('/api/orders').set('Idempotency-Key', key).send({ items })
  const line = (productId, quantity) => ({ productId, quantity })

  it('serves liveness, database readiness and configured CORS headers', async () => {
    await app.get('/api/health').set('Origin', 'http://localhost:5173')
      .expect('Access-Control-Allow-Origin', 'http://localhost:5173').expect(200, { status: 'ok' })
    await app.get('/api/ready').expect(200, { status: 'ready' })
    await app.get('/api/unknown').expect(404)
  })

  it('validates administrator authorization and reports request errors', async () => {
    await app.post('/api/products').send(product).expect(401)
    await app.delete('/api/products/1').set('Authorization', 'Bearer wrong').expect(401)
    await request(createApp(pool, { adminToken: token, adminEnabled: false }))
      .post('/api/products').set('Authorization', authorization).send(product).expect(403)
    await app.post('/api/products').set('Authorization', authorization).send({ ...product, stock: -1 }).expect(400)
    await app.post('/api/products').type('json').send('{bad').expect(400)
    await app.post('/api/products').send({ description: 'x'.repeat(33000) }).expect(413)
    await app.get('/api/products/no').expect(400)
    await app.get('/api/orders/no').expect(400)
    await order([line(1, 0)]).expect(400)
    await app.post('/api/orders').send({ items: [line(1, 1)] }).expect(400)
    await app.get(`/api/orders/${randomUUID()}`).expect(404)
  })

  it('creates, reads, updates and archives products', async () => {
    await app.get('/api/products').expect(200, [])
    const { body } = await create()
    expect(body).toMatchObject({ ...product, currency: 'EUR' })
    await app.get('/api/products').expect(200, [body])
    await app.get(`/api/products/${body.id}`).expect(200, body)
    const path = `/api/products/${body.id}`
    await app.put(path).set('Authorization', authorization).send({ ...product, name: 'Updated', stock: 4, revision: body.revision })
      .expect(200).expect(({ body }) => expect(body).toMatchObject({ name: 'Updated', stock: 4 }))
    await app.delete(path).set('Authorization', authorization).expect(204)
    await app.get(path).expect(404)
    await app.put(path).set('Authorization', authorization).send({ ...product, revision: body.revision }).expect(404)
    await app.delete(path).set('Authorization', authorization).expect(404)
    await app.get('/api/products').expect(200, [])
    await order([line(body.id, 1)]).expect(409)
  })

  it('records historical prices, decrements inventory and replays matching checkout requests', async () => {
    const { body: item } = await create()
    const key = randomUUID()
    const { body } = await order([line(item.id, 2)], key).expect(201)
    expect(body).toMatchObject({ status: 'confirmed', totalCents: 2400, items: [{ name: product.name, quantity: 2 }] })
    await app.get(`/api/products/${item.id}`).expect(({ body }) => expect(body.stock).toBe(1))
    await app.put(`/api/products/${item.id}`).set('Authorization', authorization)
      .send({ ...product, revision: item.revision }).expect(409)
      .expect(({ body }) => expect(body.error.code).toBe('STALE_PRODUCT'))
    await app.delete(`/api/products/${item.id}`).set('Authorization', authorization).expect(204)
    await app.get(`/api/orders/${body.id}`).expect('Cache-Control', 'no-store').expect(200, body)
    await order([line(item.id, 2)], key).expect(200, body)
    await order([line(item.id, 1)], key).expect(409)
  })

  it('rolls back an earlier stock update and every insert when a later line is unavailable', async () => {
    const { body: first } = await create()
    const { body: second } = await create({ stock: 0 })
    const result = await order([line(second.id, 1), line(first.id, 1)]).expect(409)
    expect(result.body.error.code).toBe('INSUFFICIENT_STOCK')
    await app.get(`/api/products/${first.id}`).expect(({ body }) => expect(body.stock).toBe(3))
    const { rows } = await pool.query('SELECT (SELECT COUNT(*) FROM orders)::int AS orders, (SELECT COUNT(*) FROM order_lines)::int AS lines')
    expect(rows).toEqual([{ orders: 0, lines: 0 }])
  })

  it('allows exactly one of two concurrent orders for the final unit', async () => {
    const { body: item } = await create({ stock: 1 })
    const results = await Promise.all([order([line(item.id, 1)]), order([line(item.id, 1)])])
    expect(results.map(result => result.status).sort()).toEqual([201, 409])
    await app.get(`/api/products/${item.id}`).expect(({ body }) => expect(body.stock).toBe(0))
  })

  it('creates one order for concurrent retries with the same checkout key', async () => {
    const { body: item } = await create()
    const key = randomUUID()
    const results = await Promise.all([order([line(item.id, 1)], key), order([line(item.id, 1)], key)])
    expect(results.map(result => result.status).sort()).toEqual([200, 201])
    expect(results[0].body.id).toBe(results[1].body.id)
    await app.get(`/api/products/${item.id}`).expect(({ body }) => expect(body.stock).toBe(2))
  })
})

it('reports unready and masks storage failures', async () => {
  const failure = vi.fn().mockRejectedValue(new Error('Private database connection detail'))
  const app = request(createApp({ query: failure }))
  await app.get('/api/health').expect(200)
  await app.get('/api/ready').expect(503)
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  try {
    await app.get('/api/products').expect(500, {
      error: { code: 'INTERNAL_ERROR', message: 'The request could not be completed.' }
    })
    expect(log).toHaveBeenCalledWith('Unexpected API error', 'Error')
  } finally {
    log.mockRestore()
  }
})
