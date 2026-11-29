import pg from 'pg'
import { migrate } from '../apps/api/src/migrations.js'
import { adminFixtureToken, apiPort, e2eDatabaseUrl } from './config.mjs'

const databaseUrl = e2eDatabaseUrl()
const pool = new pg.Pool({ connectionString: databaseUrl, connectionTimeoutMillis: 4000 })
try {
  await migrate(pool)
} finally {
  await pool.end()
}

Object.assign(process.env, {
  DATABASE_URL: databaseUrl,
  HOST: '127.0.0.1',
  PORT: String(apiPort),
  NODE_ENV: 'test',
  ADMIN_TOKEN: adminFixtureToken
})
await import('../apps/api/server.js')
