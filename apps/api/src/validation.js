import { z } from 'zod'

const productId = z.number().int().min(1).max(2147483647)
export const routeProductId = z.string().regex(/^[1-9]\d*$/).transform(Number).pipe(productId)
export const uuid = z.uuid()
export const productInput = z.strictObject({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().min(1).max(1000),
  priceCents: z.number().int().min(1).max(10000000),
  stock: z.number().int().min(0).max(1000000)
})
export const productUpdate = productInput.extend({ revision: productId })
export const orderInput = z.strictObject({
  items: z.array(z.strictObject({
    productId,
    quantity: z.number().int().min(1).max(100)
  })).min(1).max(50).refine(items => new Set(items.map(item => item.productId)).size === items.length, {
    message: 'List each product only once'
  })
})

export class HttpError extends Error {
  constructor(status, code, message, details) {
    super(message)
    Object.assign(this, { status, code, details })
  }
}

export function validate(schema, input) {
  const result = schema.safeParse(input)
  if (result.success) return result.data
  throw new HttpError(400, 'VALIDATION_ERROR', 'Check the submitted values.', result.error.issues.map(
    ({ path, message }) => ({ field: path.join('.') || 'request', message })
  ))
}
