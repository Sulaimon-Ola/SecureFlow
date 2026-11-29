import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'

const origin = process.argv[2] ?? 'http://127.0.0.1:8089'

async function get(path, status = 200, options) {
  const response = await fetch(new URL(path, origin), { ...options, signal: AbortSignal.timeout(5000) })
  assert.equal(response.status, status, path)
  return response
}

assert.match(await (await get('/')).text(), /<title>SecureFlow<\/title>/)
assert.match(await (await get('/cart')).text(), /<div id="root">/)
assert.deepEqual(await (await get('/api/ready')).json(), { status: 'ready' })
const products = await (await get('/api/products')).json()
const product = products.find(item => item.name === 'Staging smoke mug')
assert.ok(product && product.stock >= 1, 'Expected a fictional smoke-test product')
const order = await (await get('/api/orders', 201, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'Idempotency-Key': randomUUID() },
  body: JSON.stringify({ items: [{ productId: product.id, quantity: 1 }] })
})).json()
assert.equal((await (await get(`/api/orders/${order.id}`)).json()).status, 'confirmed')
assert.equal((await (await get(`/api/products/${product.id}`)).json()).stock, product.stock - 1)
await get('/api/products', 403, { method: 'POST' })
console.log('PASS: SPA fallback, readiness, product lookup, persisted order, stock decrement, and disabled administration')
