import { createHash } from 'node:crypto'
import { HttpError } from './validation.js'

export async function getOrder(db, id) {
  const { rows: [order] } = await db.query(
    'SELECT id, status, created_at AS "createdAt" FROM orders WHERE id = $1', [id]
  )
  if (!order) throw new HttpError(404, 'ORDER_NOT_FOUND', 'Order not found.')
  const { rows: items } = await db.query(
    `SELECT product_id AS "productId", product_name AS name, price_cents AS "priceCents", quantity
     FROM order_lines WHERE order_id = $1 ORDER BY product_id`, [id]
  )
  return {
    ...order,
    items,
    currency: 'EUR',
    totalCents: items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0)
  }
}

export async function placeOrder(pool, key, requestedItems) {
  const items = [...requestedItems].sort((left, right) => left.productId - right.productId)
  const hash = createHash('sha256').update(JSON.stringify(items.map(item => [item.productId, item.quantity]))).digest('hex')
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const { rows: [created] } = await client.query(
      `INSERT INTO orders (idempotency_key, items_hash) VALUES ($1, $2)
       ON CONFLICT (idempotency_key) DO NOTHING RETURNING id`, [key, hash]
    )
    if (!created) {
      const { rows: [existing] } = await client.query(
        'SELECT id, items_hash FROM orders WHERE idempotency_key = $1', [key]
      )
      if (existing.items_hash !== hash) {
        throw new HttpError(409, 'IDEMPOTENCY_CONFLICT', 'This checkout key was already used for different items.')
      }
      const order = await getOrder(client, existing.id)
      await client.query('COMMIT')
      return { order, created: false }
    }

    const { rows: products } = await client.query(
      `SELECT id, name, price_cents, stock FROM products
       WHERE id = ANY($1::integer[]) AND archived_at IS NULL ORDER BY id FOR UPDATE`,
      [items.map(item => item.productId)]
    )
    const byId = new Map(products.map(product => [product.id, product]))
    for (const { productId, quantity } of items) {
      const product = byId.get(productId)
      if (!product || product.stock < quantity) {
        throw new HttpError(409, 'INSUFFICIENT_STOCK', `The requested quantity for product ${productId} is unavailable.`)
      }
      await client.query('UPDATE products SET stock = stock - $1, revision = revision + 1 WHERE id = $2', [quantity, productId])
      await client.query(
        'INSERT INTO order_lines (order_id, product_id, product_name, price_cents, quantity) VALUES ($1, $2, $3, $4, $5)',
        [created.id, productId, product.name, product.price_cents, quantity]
      )
    }
    const order = await getOrder(client, created.id)
    await client.query('COMMIT')
    return { order, created: true }
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}
