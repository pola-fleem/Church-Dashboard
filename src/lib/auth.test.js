import { test } from 'node:test'
import assert from 'node:assert/strict'
import { getToken, saveSession } from './auth.js'

const store = new Map()
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) }

test('a session lasts one day at most', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 0 })
  saveSession({ token: 'x', expiresAt: '2099-01-01T00:00:00Z' })
  t.mock.timers.setTime(86_399_000)
  assert.equal(getToken(), 'x')
  t.mock.timers.setTime(86_401_000)
  assert.equal(getToken(), null)
  assert.equal(store.size, 0)
})
