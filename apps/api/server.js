import pg from 'pg'
import { createApp } from './src/app.js'
import { loadConfig } from './src/config.js'

const config = loadConfig()
const pool = new pg.Pool({ connectionString: config.databaseUrl, connectionTimeoutMillis: 3000 })
pool.on('error', error => console.error('Idle database connection error', error.code ?? error.name))
const server = createApp(pool, config).listen(config.port, config.host, () => {
  console.log(`SecureFlow API listening on http://${config.host}:${config.port}`)
})
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => server.close(() => void pool.end()))
}
