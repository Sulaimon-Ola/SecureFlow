import { randomUUID } from 'node:crypto'
import { expect, test } from '@playwright/test'
import pg from 'pg'
import { adminFixtureToken, e2eDatabaseUrl } from './config.mjs'

let pool

test.beforeAll(() => {
  pool = new pg.Pool({ connectionString: e2eDatabaseUrl() })
})
test.afterAll(async () => {
  await pool?.end()
})
test.beforeEach(async () => {
  await pool.query('TRUNCATE order_lines, orders, products RESTART IDENTITY')
  await pool.query(
    'INSERT INTO products (name, description, price_cents, stock) VALUES ($1, $2, $3, $4), ($5, $6, $7, $8)',
    ['Trail mug', 'Fictional steel travel mug', 1200, 3, 'Sold-out bottle', 'Fictional steel bottle', 950, 0]
  )
})

test('loads the catalogue and renders product details', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Product catalogue' })).toBeVisible()
  await page.getByRole('link', { name: 'Trail mug' }).click()
  await expect(page.getByRole('heading', { name: 'Trail mug' })).toBeVisible()
  await expect(page.getByText('Fictional steel travel mug')).toBeVisible()
  await expect(page.getByText('€12.00 · 3 available')).toBeVisible()
})

test('authorized administrator creates and edits a product', async ({ page }) => {
  await page.goto('/admin')
  await page.getByLabel('Administrator token').fill(adminFixtureToken)
  await page.getByLabel('Name', { exact: true }).fill('Camp cup')
  await page.getByLabel('Description').fill('Fictional camp cup')
  await page.getByLabel('Price in euro cents').fill('850')
  await page.getByLabel('Stock', { exact: true }).fill('4')
  await page.getByRole('button', { name: 'Save product' }).click()
  await expect(page.getByText('Product created.')).toBeVisible()
  await page.getByRole('button', { name: 'Edit Camp cup' }).click()
  await page.getByLabel('Name', { exact: true }).fill('Enamel camp cup')
  await page.getByRole('button', { name: 'Save product' }).click()
  await expect(page.getByText('Product updated.')).toBeVisible()
  await page.getByRole('link', { name: 'SecureFlow' }).click()
  await expect(page.getByRole('link', { name: 'Enamel camp cup' })).toBeVisible()
})

test('checks out, reloads confirmation and observes inventory decrement', async ({ page }, info) => {
  await page.goto('/products/1')
  await page.getByRole('button', { name: 'Add to cart' }).click()
  await page.getByRole('link', { name: 'Cart (1)' }).click()
  await page.getByLabel('Quantity for Trail mug').selectOption('2')
  await expect(page.getByText('Estimated total €24.00')).toBeVisible()
  await page.getByRole('link', { name: 'Go to checkout' }).click()
  await page.getByRole('button', { name: 'Place order' }).click()
  await expect(page).toHaveURL(/\/orders\/[a-f0-9-]+$/)
  await expect(page.getByRole('heading', { name: 'Order confirmation' })).toBeVisible()
  await expect(page.getByText('confirmed', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByText('confirmed', { exact: true })).toBeVisible()
  await expect(page.getByText('€24.00', { exact: true })).toBeVisible()
  await info.attach('order confirmation', { body: await page.screenshot(), contentType: 'image/png' })
  await page.getByRole('link', { name: 'Continue shopping' }).click()
  await expect(page.getByRole('listitem').filter({ hasText: 'Trail mug' })).toContainText('1 available')
})

test('rejects invalid checkout without changing inventory', async ({ request }) => {
  const response = await request.post('/api/orders', {
    headers: { 'Idempotency-Key': randomUUID() },
    data: { items: [{ productId: 1, quantity: 0 }] }
  })
  expect(response.status()).toBe(400)
  expect(await response.json()).toMatchObject({ error: { code: 'VALIDATION_ERROR' } })
  expect(await (await request.get('/api/products/1')).json()).toMatchObject({ stock: 3 })
})

test('blocks unavailable products in the browser and at the API', async ({ page, request }) => {
  await page.goto('/products/2')
  await expect(page.getByRole('button', { name: 'Add to cart' })).toBeDisabled()
  const response = await request.post('/api/orders', {
    headers: { 'Idempotency-Key': randomUUID() },
    data: { items: [{ productId: 2, quantity: 1 }] }
  })
  expect(response.status()).toBe(409)
  expect(await response.json()).toMatchObject({ error: { code: 'INSUFFICIENT_STOCK' } })
})

test('rejects unauthenticated administration and displays token failure', async ({ page, request }) => {
  const original = await request.get('/api/products')
  const response = await request.post('/api/products', {
    data: { name: 'Unauthorized mug', description: 'Fictional fixture', priceCents: 1200, stock: 1 }
  })
  expect(response.status()).toBe(401)
  expect(await (await request.get('/api/products')).json()).toEqual(await original.json())

  await page.goto('/admin')
  await expect(page.getByRole('button', { name: 'Save product' })).toBeDisabled()
  await page.getByLabel('Administrator token').fill('wrong-fictional-token')
  await page.getByLabel('Name', { exact: true }).fill('Unauthorized mug')
  await page.getByLabel('Description').fill('Fictional fixture')
  await page.getByLabel('Price in euro cents').fill('1200')
  await page.getByLabel('Stock', { exact: true }).fill('1')
  await page.getByRole('button', { name: 'Save product' }).click()
  await expect(page.getByRole('alert')).toContainText('valid administrator token')
})

test('catalogue and cart remain usable in a narrow viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const productLink = page.getByRole('link', { name: 'Trail mug' })
  await expect(productLink).toBeVisible()
  await expect.poll(() => page.locator('html').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
  await productLink.click()
  await page.getByRole('button', { name: 'Add to cart' }).click()
  await page.getByRole('link', { name: 'Cart (1)' }).click()
  await expect(page.getByRole('heading', { name: 'Shopping cart' })).toBeVisible()
  await expect.poll(() => page.locator('html').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
})
