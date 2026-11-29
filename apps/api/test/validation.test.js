import { describe, expect, it } from 'vitest'
import { loadConfig } from '../src/config.js'
import { orderInput, productInput, routeProductId, validate } from '../src/validation.js'

describe('API validation', () => {
  const valid = { name: '  Trail mug ', description: ' Steel ', priceCents: 1200, stock: 0 }

  it('normalizes valid product strings and accepts zero stock', () => {
    expect(validate(productInput, valid)).toEqual({ ...valid, name: 'Trail mug', description: 'Steel' })
  })

  it.each([{ name: ' ' }, { description: 'x'.repeat(1001) }, { priceCents: 1.5 },
    { priceCents: '1200' }, { stock: -1 }, { currency: 'USD' }])('rejects invalid product fields %o', fields => {
    expect(() => validate(productInput, { ...valid, ...fields })).toThrow('Check the submitted values.')
  })

  it('rejects invalid product IDs and repeated order lines', () => {
    expect(() => validate(routeProductId, '2147483648')).toThrow()
    expect(() => validate(routeProductId, '1.5')).toThrow()
    const item = { productId: 1, quantity: 1 }
    expect(() => validate(orderInput, { items: [item, item] })).toThrow()
    expect(() => validate(orderInput, { items: [{ ...item, quantity: 101 }] })).toThrow()
  })

  it('requires the database URL and disables administration in production', () => {
    expect(() => loadConfig({})).toThrow('DATABASE_URL')
    expect(() => loadConfig({ PORT: 'bad' })).toThrow('PORT')
    expect(loadConfig({ DATABASE_URL: 'test', NODE_ENV: 'production' })).toMatchObject({
      adminEnabled: false, port: 3000, host: '127.0.0.1'
    })
  })
})
