import { readFileSync } from 'node:fs'

export function databaseUrl(env = process.env) {
  if (env.DATABASE_URL) return env.DATABASE_URL
  if (!env.DATABASE_PASSWORD_FILE || !env.DATABASE_HOST) {
    throw new Error('DATABASE_URL or DATABASE_PASSWORD_FILE and DATABASE_HOST are required')
  }
  const url = new URL(`postgresql://secureflow_app@${env.DATABASE_HOST}/secureflow`)
  const password = readFileSync(env.DATABASE_PASSWORD_FILE, 'utf8').trimEnd()
  if (!password) throw new Error('Database password file is empty')
  url.password = encodeURIComponent(password)
  return url.href
}

export function loadConfig(env = process.env) {
  const port = Number(env.PORT ?? 3000)
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535')
  }
  const metricsPort = env.METRICS_PORT === undefined ? undefined : Number(env.METRICS_PORT)
  if (metricsPort !== undefined && (!Number.isInteger(metricsPort) || metricsPort < 1 || metricsPort > 65535 || metricsPort === port)) {
    throw new Error('METRICS_PORT must be a valid port distinct from PORT')
  }
  return {
    metricsPort,
    databaseUrl: databaseUrl(env),
    port,
    host: env.HOST ?? '127.0.0.1',
    adminToken: env.ADMIN_TOKEN,
    adminEnabled: env.NODE_ENV !== 'production',
    webOrigin: env.WEB_ORIGIN
  }
}
