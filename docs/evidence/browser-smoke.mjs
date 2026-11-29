import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const baseUrl = process.env.SMOKE_URL ?? 'http://localhost:4173'
const executablePath = process.env.CHROMIUM_PATH
const token = process.env.ADMIN_TOKEN
if (!token) throw new Error('Export the local ADMIN_TOKEN used by the running API')

const browser = await chromium.launch({ executablePath })
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  await page.goto(baseUrl)
  await page.getByRole('heading', { name: 'Product catalogue' }).waitFor()
  const readiness = await page.request.get(`${baseUrl}/api/ready`)
  assert.equal(readiness.status(), 200)
  assert.deepEqual(await readiness.json(), { status: 'ready' })
  console.log('PASS built catalogue and proxied database readiness')

  const product = `Smoke mug ${crypto.randomUUID().slice(0, 8)}`
  await page.getByRole('link', { name: 'Administration' }).click()
  await page.getByLabel('Administrator token').fill(token)
  await page.getByLabel('Name', { exact: true }).fill(product)
  await page.getByLabel('Description').fill('Fictional travel mug')
  await page.getByLabel('Price in euro cents').fill('1200')
  await page.getByLabel('Stock', { exact: true }).fill('2')
  await page.getByRole('button', { name: 'Save product' }).click()
  await page.getByText('Product created.', { exact: true }).waitFor()
  console.log('PASS created product through browser administration')

  await page.getByRole('link', { name: 'SecureFlow' }).click()
  await page.getByRole('link', { name: product }).click()
  await page.getByRole('button', { name: 'Add to cart' }).click()
  await page.getByRole('link', { name: 'Cart (1)' }).click()
  await page.getByRole('link', { name: 'Go to checkout' }).click()
  await page.getByRole('button', { name: 'Place order' }).click()
  await page.getByRole('heading', { name: 'Order confirmation' }).waitFor()
  await page.getByText('confirmed', { exact: true }).waitFor()
  await page.getByText('€12.00', { exact: true }).waitFor()
  await page.reload()
  await page.getByText('confirmed', { exact: true }).waitFor()
  console.log('PASS cart, checkout, persisted order confirmation and total')

  await page.getByRole('link', { name: 'Continue shopping' }).click()
  const card = page.getByRole('listitem').filter({ has: page.getByRole('link', { name: product }) })
  await card.getByText('1 available', { exact: true }).waitFor()
  const dimensions = await page.locator('html').evaluate(element => [element.scrollWidth, element.clientWidth])
  assert.ok(dimensions[0] <= dimensions[1], 'Catalogue should fit the narrow viewport')
  console.log('PASS persisted stock decrement and 390px catalogue width')
} finally {
  await browser.close()
}
