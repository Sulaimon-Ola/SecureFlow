import { expect, it } from 'vitest'

it('demonstrates that a failing assertion blocks the build', () => {
  expect('controlled failure').toBe('expected success')
})
