import { test } from 'node:test'
import assert from 'node:assert/strict'
import { teacherPayload } from './payload.js'

test('trims text and converts picked ids to numbers', () => {
  const form = { fullName: ' مينا ', phone: ' 01200000000 ', picked: { 10: 'x' } }
  assert.deepEqual(teacherPayload(form), { fullName: 'مينا', phone: '01200000000', gradeSubjectIds: [10] })
})
