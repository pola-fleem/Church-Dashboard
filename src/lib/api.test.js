import { test } from 'node:test'
import assert from 'node:assert/strict'
import { api } from './api.js'
import { teacherPayload } from './payload.js'

globalThis.localStorage = { getItem: () => null, removeItem() {} }
const reply = (data) => async () => new Response(JSON.stringify({ success: true, data }))

test('network failure becomes an Arabic ApiError', async () => {
  globalThis.fetch = async () => { throw new TypeError('Failed to fetch') }
  await assert.rejects(api.get('subjects'), { status: 0, message: 'تعذر الاتصال بالخادم' })
})

test('getAll walks every page', async () => {
  globalThis.fetch = async (url) => reply({ items: [url], hasNext: !url.includes('pageNumber=3') })()
  assert.equal((await api.getAll('subjects')).length, 3)
})

test('unchanged teacher links are not sent', () => {
  const form = { fullName: 'a', phone: '1', picked: { 10: 'x' }, initialIds: [10] }
  assert.equal('gradeSubjectIds' in teacherPayload(form), false)
  assert.deepEqual(teacherPayload({ ...form, picked: {} }).gradeSubjectIds, [])
})
