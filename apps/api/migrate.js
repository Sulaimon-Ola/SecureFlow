import pg from 'pg'
import { databaseUrl } from './src/config.js'
import { migrate } from './src/migrations.js'

const pool = new pg.Pool({ connectionString: databaseUrl() })
try {
  await migrate(pool)
} finally {
  await pool.end()
}
