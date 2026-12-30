import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mergeRows, normalizePhone, revalidate, scheduleError } from './groups.js'

const slot = (startTime, endTime) => ({ dayOfWeek: 6, startTime, endTime })

test('schedules: back to back allowed, overlap blocked', () => {
  assert.equal(scheduleError([slot('16:00', '18:00'), slot('18:00', '20:00')]), '')
  assert.ok(scheduleError([slot('16:00', '18:00'), slot('17:00', '')]))
  assert.ok(scheduleError([slot('16:00', '16:00')]))
})

test('draft: phones normalized, duplicates flagged, merge skips repeats', () => {
  assert.equal(normalizePhone('+20 ١٢٠٠٠٠٠٠٠٠'), '01200000000')
  const row = { fullName: 'a', nationalId: '30000000000000', phone: '01200000000' }
  assert.deepEqual(revalidate([row, row]).map((r) => r.status), ['Invalid', 'Invalid'])
  assert.equal(mergeRows([row], [row]).skipped, 1)
})

test('backend errors stay until their own row is edited', () => {
  const row = { fullName: 'a', nationalId: '30000000000001', phone: '01200000000', status: 'Invalid', serverErrors: ['x'] }
  assert.deepEqual(revalidate([row])[0].errors, ['x'])
  assert.equal(revalidate([{ ...row, serverErrors: [] }])[0].status, 'New')
})

test('timetable starts on Saturday and sorts by time', async () => {
  const { sessionsByDay } = await import('./groups.js')
  const week = sessionsByDay([{ schedules: [slot('18:00'), slot('09:00')] }])
  assert.equal(week[0].day, 6)
  assert.deepEqual(week[0].sessions.map((s) => s.slot.startTime), ['09:00', '18:00'])
})

test('attendance code accepts digits only', async () => {
  const { normalizeCode } = await import('./groups.js')
  assert.equal(normalizeCode(' ١٠٠٠١ '), '10001')
  assert.equal(normalizeCode('https://x.test/10001'), null)
})

test('soft warnings: bad birth date and parent phone', async () => {
  const { softWarnings } = await import('./groups.js')
  assert.equal(softWarnings({ nationalId: '31001010100011' }).length, 0)
  assert.equal(softWarnings({ nationalId: '31013010100011', parentPhone: '12' }).length, 2)
})

test('409 kinds are told apart', async () => {
  const { isTimeClash } = await import('./groups.js')
  assert.equal(isTimeClash({ status: 409, message: 'طلاب مسجّلين بالفعل مع نفس المدرس' }), false)
  assert.equal(isTimeClash({ status: 409, message: 'تعارض في معاد المدرس' }), true)
})

test('check-in opens 30 minutes early and closes at the end time', async () => {
  const { checkInWindow } = await import('./groups.js')
  const slots = [{ dayOfWeek: 2, startTime: '21:26:00', endTime: '21:55:00' }]
  const at = (h, m) => checkInWindow(slots, '2026-12-29', new Date(2026, 11, 29, h, m))
  assert.deepEqual(at(20, 55), { open: false, opensAt: '20:56' })
  assert.equal(at(20, 56).open, true)
  assert.equal(at(21, 55).open, true)
  assert.deepEqual(at(21, 56), { open: false, closedAt: '21:55' })
})

