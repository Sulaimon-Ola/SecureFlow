// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import App from '../src/App.jsx'

const mug = { id: 1, name: 'Trail mug', description: 'Steel travel mug', priceCents: 1200, stock: 3 }
const bottle = { ...mug, id: 2, name: 'Bottle', stock: 0 }
const order = { id: 'confirmed-reference', status: 'confirmed', totalCents: 2400,
  items: [{ productId: 1, name: mug.name, quantity: 2, priceCents: 1200 }] }

function mount(path, handler) {
  const fetch = vi.fn(async (url, options) => {
    const [payload, status = 200] = await handler(url, options)
    return status === 204 ? new Response(null, { status }) : Response.json(payload, { status })
  })
  vi.stubGlobal('fetch', fetch)
  render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)
  return { fetch, user: userEvent.setup() }
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('shows the catalogue, selects quantity, retries checkout with the same key and renders the confirmation', async () => {
  const keys = []
  const { user } = mount('/', (url, options) => {
    if (url === '/api/products') return [[mug, bottle]]
    if (url === '/api/products/1') return [mug]
    if (url === '/api/orders') {
      keys.push(options.headers.get('Idempotency-Key'))
      expect(JSON.parse(options.body)).toEqual({ items: [{ productId: 1, quantity: 2 }] })
      if (keys.length === 1) return [{ error: { message: 'Try again.' } }, 503]
      return [order, 201]
    }
    expect(url).toBe('/api/orders/confirmed-reference')
    return [order]
  })
  expect(screen.getByRole('status')).toHaveTextContent('Loading')
  await user.click(await screen.findByRole('link', { name: mug.name }))
  await user.click(await screen.findByRole('button', { name: 'Add to cart' }))
  expect(screen.getByRole('status')).toHaveTextContent('added to cart')
  await user.click(screen.getByRole('link', { name: 'Cart (1)' }))
  await user.selectOptions(screen.getByLabelText('Quantity for Trail mug'), '2')
  expect(screen.getByText('Estimated total €24.00')).toBeVisible()
  await user.click(screen.getByRole('link', { name: 'Go to checkout' }))
  await user.click(screen.getByRole('button', { name: 'Place order' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Try again.')
  await user.click(screen.getByRole('button', { name: 'Place order' }))
  expect(await screen.findByText('confirmed')).toBeVisible()
  expect(screen.getByRole('link', { name: 'Cart (0)' })).toBeVisible()
  expect(keys).toEqual([expect.stringMatching(/^[0-9a-f-]{36}$/), keys[0]])
})

it('disables adding unavailable products and supports removing a cart item', async () => {
  const { user } = mount('/', url => [url.endsWith('/1') ? mug : url.endsWith('/2') ? bottle : [mug, bottle]])
  await user.click(await screen.findByRole('link', { name: bottle.name }))
  expect(await screen.findByRole('button', { name: 'Add to cart' })).toBeDisabled()
  await user.click(screen.getByRole('link', { name: 'SecureFlow' }))
  await user.click(await screen.findByRole('link', { name: mug.name }))
  await user.click(await screen.findByRole('button', { name: 'Add to cart' }))
  await user.click(screen.getByRole('button', { name: 'Add to cart' }))
  await user.click(screen.getByRole('link', { name: 'Cart (2)' }))
  await user.click(screen.getByRole('button', { name: 'Remove Trail mug' }))
  expect(screen.getByText('Your cart is empty.', { exact: false })).toBeVisible()
})

it('surfaces catalogue errors and validation details', async () => {
  mount('/', () => [{ error: { message: 'Bad request.', details: [{ field: 'name', message: 'Required' }] } }, 400])
  expect(await screen.findByRole('alert')).toHaveTextContent('Bad request. name: Required')
})

it('handles a network interruption', async () => {
  mount('/', () => { throw new TypeError('Network transport') })
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach SecureFlow')
})

it('saves, edits and archives products with the supplied admin token', async () => {
  let products = []
  let reject = true
  const { user } = mount('/admin', (_url, { method, headers, body }) => {
    if (method === 'GET') return [products]
    expect(headers.get('Authorization')).toBe('Bearer fixture-token')
    if (reject) {
      reject = false
      return [{ error: { message: 'Enter a valid administrator token.' } }, 401]
    }
    if (method === 'DELETE') {
      products = []
      return [null, 204]
    }
    products = [{ id: 1, revision: 1, ...JSON.parse(body) }]
    return [products[0], method === 'POST' ? 201 : 200]
  })
  const save = screen.getByRole('button', { name: 'Save product' })
  expect(save).toBeDisabled()
  await user.type(screen.getByLabelText('Administrator token'), 'fixture-token')
  await user.type(screen.getByLabelText('Name'), mug.name)
  await user.type(screen.getByLabelText('Description'), mug.description)
  await user.type(screen.getByLabelText('Price in euro cents'), '1200')
  await user.type(screen.getByLabelText('Stock'), '3')
  await user.click(save)
  expect(await screen.findByRole('alert')).toHaveTextContent('valid administrator token')
  await user.click(save)
  expect(await screen.findByText('Product created.')).toBeVisible()

  await user.click(await screen.findByRole('button', { name: 'Edit Trail mug' }))
  await user.click(screen.getByRole('button', { name: 'Cancel edit' }))
  await user.click(screen.getByRole('button', { name: 'Edit Trail mug' }))
  await user.clear(screen.getByLabelText('Name'))
  await user.type(screen.getByLabelText('Name'), 'Travel mug')
  await user.click(save)
  expect(await screen.findByText('Product updated.')).toBeVisible()

  const archive = await screen.findByRole('button', { name: 'Archive Travel mug' })
  vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
  await user.click(archive)
  expect(archive).toBeVisible()
  await user.click(archive)
  expect(await screen.findByText('Product archived.')).toBeVisible()
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Archive Travel mug' })).not.toBeInTheDocument())
})

it('refreshes the administration list after a stale edit', async () => {
  let current = { ...mug, revision: 1 }
  const { user } = mount('/admin', (_url, { method }) => {
    if (method === 'GET') return [[current]]
    current = { ...current, stock: 2, revision: 2 }
    return [{ error: { code: 'STALE_PRODUCT', message: 'This product changed.' } }, 409]
  })
  await user.type(screen.getByLabelText('Administrator token'), 'fixture-token')
  await user.click(await screen.findByRole('button', { name: 'Edit Trail mug' }))
  await user.click(screen.getByRole('button', { name: 'Save product' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('This product changed.')
  expect(await screen.findByText('€12.00 · 2 in stock')).toBeVisible()
})
