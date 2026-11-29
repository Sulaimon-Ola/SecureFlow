export const adminFixtureToken = 'secureflow-e2e-fixture-not-a-deployed-secret'
export const apiPort = 4300
export const webPort = 4174

export function e2eDatabaseUrl(env = process.env) {
  if (!env.E2E_DATABASE_URL) throw new Error('Set E2E_DATABASE_URL to a disposable secureflow_e2e database')
  const url = new URL(env.E2E_DATABASE_URL)
  if (!['postgresql:', 'postgres:'].includes(url.protocol) ||
      !['127.0.0.1', 'localhost'].includes(url.hostname) || url.pathname !== '/secureflow_e2e' || url.search || url.hash) {
    throw new Error('E2E_DATABASE_URL must point to the loopback secureflow_e2e fixture database')
  }
  return url.href
}
