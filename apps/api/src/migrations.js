import { readdir, readFile } from 'node:fs/promises'

const directory = new URL('../migrations/', import.meta.url)

export async function migrate(pool, report = console.log) {
  const files = (await readdir(directory)).filter(file => /^\d+_[\w]+\.sql$/.test(file)).sort()
  const client = await pool.connect()
  const applied = []
  try {
    await client.query('BEGIN')
    await client.query('SELECT pg_advisory_xact_lock(730141)')
    await client.query('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY)')
    const { rows } = await client.query('SELECT name FROM schema_migrations')
    const installed = new Set(rows.map(row => row.name))
    for (const file of files) {
      if (installed.has(file)) continue
      await client.query(await readFile(new URL(file, directory), 'utf8'))
      await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file])
      applied.push(file)
    }
    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
  report(applied.length ? `Applied: ${applied.join(', ')}` : 'Database schema is up to date')
}
