export function databaseUrl(env = process.env) {
  if (!env.DATABASE_URL) throw new Error('DATABASE_URL is required')
  return env.DATABASE_URL
}

export function loadConfig(env = process.env) {
  const port = Number(env.PORT ?? 3000)
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535')
  }
  return {
    databaseUrl: databaseUrl(env),
    port,
    host: env.HOST ?? '127.0.0.1',
    adminToken: env.ADMIN_TOKEN,
    adminEnabled: env.NODE_ENV !== 'production',
    webOrigin: env.WEB_ORIGIN
  }
}
