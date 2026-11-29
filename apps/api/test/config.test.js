import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import pg from 'pg'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { databaseUrl } from '../src/config.js'

let directory
let passwordFile

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'secureflow-config-'))
  passwordFile = join(directory, 'password')
})
afterEach(() => rmSync(directory, { recursive: true, force: true }))

it('loads the non-superuser database identity and encodes a mounted fixture password', () => {
  const fixture = 'fixture%value:/#'
  writeFileSync(passwordFile, `${fixture}\n`)
  const client = new pg.Client({
    connectionString: databaseUrl({ DATABASE_PASSWORD_FILE: passwordFile, DATABASE_HOST: 'db' })
  })
  expect(client.connectionParameters).toMatchObject({
    user: 'secureflow_app', password: fixture, host: 'db', database: 'secureflow'
  })
})

it('rejects an empty mounted password file', () => {
  writeFileSync(passwordFile, '\n')
  expect(() => databaseUrl({ DATABASE_PASSWORD_FILE: passwordFile, DATABASE_HOST: 'db' })).toThrow('empty')
})
