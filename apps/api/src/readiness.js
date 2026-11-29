export async function checkReadiness(pool) {
  try {
    await pool.query('SELECT 1 FROM products LIMIT 0')
    await pool.query('SELECT 1 FROM orders CROSS JOIN order_lines LIMIT 0')
    return true
  } catch {
    return false
  }
}
