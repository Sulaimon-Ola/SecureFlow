import { createHash, timingSafeEqual } from 'node:crypto'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { getOrder, placeOrder } from './orders.js'
import { HttpError, orderInput, productInput, productUpdate, routeProductId, uuid, validate } from './validation.js'

const fields = 'id, name, description, price_cents AS "priceCents", stock, revision, \'EUR\' AS currency'
const hashToken = value => createHash('sha256').update(value).digest()

export function createApp(pool, { adminToken, adminEnabled, webOrigin } = {}) {
  const app = express()
  app.disable('x-powered-by')
  app.use(helmet())
  if (webOrigin) app.use(cors({ origin: webOrigin }))
  app.use(express.json({ limit: '32kb' }))

  function authorize(req, res, next) {
    if (!adminEnabled || !adminToken || adminToken.length < 24) {
      throw new HttpError(403, 'ADMIN_DISABLED', 'Product administration is disabled.')
    }
    const value = req.get('authorization') ?? ''
    if (!timingSafeEqual(hashToken(value), hashToken(`Bearer ${adminToken}`))) {
      return res.set('WWW-Authenticate', 'Bearer').status(401).json({
        error: { code: 'UNAUTHORIZED', message: 'Enter a valid administrator token.' }
      })
    }
    next()
  }

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }))
  app.get('/api/ready', async (_req, res) => {
    try {
      await pool.query('SELECT 1 FROM products LIMIT 0')
      await pool.query('SELECT 1 FROM orders CROSS JOIN order_lines LIMIT 0')
      res.json({ status: 'ready' })
    } catch {
      throw new HttpError(503, 'NOT_READY', 'The database is unavailable or migrations are pending.')
    }
  })

  app.get('/api/products', async (_req, res) => {
    const { rows } = await pool.query(`SELECT ${fields} FROM products WHERE archived_at IS NULL ORDER BY id`)
    res.json(rows)
  })
  app.get('/api/products/:id', async (req, res) => {
    const id = validate(routeProductId, req.params.id)
    const { rows: [product] } = await pool.query(
      `SELECT ${fields} FROM products WHERE id = $1 AND archived_at IS NULL`, [id]
    )
    if (!product) throw new HttpError(404, 'PRODUCT_NOT_FOUND', 'Product not found.')
    res.json(product)
  })
  app.post('/api/products', authorize, async (req, res) => {
    const { name, description, priceCents, stock } = validate(productInput, req.body)
    const { rows: [product] } = await pool.query(
      `INSERT INTO products (name, description, price_cents, stock) VALUES ($1, $2, $3, $4)
       RETURNING ${fields}`, [name, description, priceCents, stock]
    )
    res.location(`/api/products/${product.id}`).status(201).json(product)
  })
  app.put('/api/products/:id', authorize, async (req, res) => {
    const id = validate(routeProductId, req.params.id)
    const { name, description, priceCents, stock, revision } = validate(productUpdate, req.body)
    const { rows: [product] } = await pool.query(
      `UPDATE products SET name = $1, description = $2, price_cents = $3, stock = $4, revision = revision + 1
       WHERE id = $5 AND revision = $6 AND archived_at IS NULL RETURNING ${fields}`,
      [name, description, priceCents, stock, id, revision]
    )
    if (!product) {
      const { rowCount } = await pool.query('SELECT id FROM products WHERE id = $1 AND archived_at IS NULL', [id])
      if (!rowCount) throw new HttpError(404, 'PRODUCT_NOT_FOUND', 'Product not found.')
      throw new HttpError(409, 'STALE_PRODUCT', 'This product changed. Reload the product before saving.')
    }
    res.json(product)
  })
  app.delete('/api/products/:id', authorize, async (req, res) => {
    const id = validate(routeProductId, req.params.id)
    const result = await pool.query(
      'UPDATE products SET archived_at = NOW() WHERE id = $1 AND archived_at IS NULL', [id]
    )
    if (!result.rowCount) throw new HttpError(404, 'PRODUCT_NOT_FOUND', 'Product not found.')
    res.status(204).end()
  })

  app.post('/api/orders', async (req, res) => {
    const key = validate(uuid, req.get('idempotency-key'))
    const { items } = validate(orderInput, req.body)
    const { order, created } = await placeOrder(pool, key, items)
    res.set('Cache-Control', 'no-store').location(`/api/orders/${order.id}`).status(created ? 201 : 200).json(order)
  })
  app.get('/api/orders/:id', async (req, res) => {
    const order = await getOrder(pool, validate(uuid, req.params.id))
    res.set('Cache-Control', 'no-store').json(order)
  })
  app.use((_req, _res, next) => next(new HttpError(404, 'NOT_FOUND', 'Route not found.')))
  app.use((error, _req, res, _next) => {
    if (error instanceof HttpError) {
      const { status, code, message, details } = error
      return res.status(status).json({ error: { code, message, details } })
    }
    if (error.type === 'entity.parse.failed' || error instanceof URIError) {
      return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'The request could not be parsed.' } })
    }
    if (error.type === 'entity.too.large') {
      return res.status(413).json({ error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request exceeds 32 KB.' } })
    }
    console.error('Unexpected API error', error.code ?? error.name)
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'The request could not be completed.' } })
  })
  return app
}
