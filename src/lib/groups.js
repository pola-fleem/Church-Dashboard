export const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
export const hhmm = (t) => t?.slice(0, 5) ?? ''
export const to12 = (t) => new Date(`2000-01-01T${hhmm(t)}`).toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' })
export const formatSlot = (s) => {
  return `${DAYS[s.dayOfWeek]} ${to12(s.startTime)}${s.endTime ? ` - ${to12(s.endTime)}` : ''}`
}

export function scheduleError(slots) {
  if (!slots.length) return 'أضف موعداً واحداً على الأقل'
  if (slots.some((s) => !s.startTime)) return 'وقت البداية مطلوب'
  if (slots.some((s) => s.endTime && s.endTime <= s.startTime)) return 'وقت النهاية يجب أن يكون بعد البداية'
  const sorted = [...slots].sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime))
  const clash = sorted.some((s, i) => {
    const prev = sorted[i - 1]
    return prev?.dayOfWeek === s.dayOfWeek && (prev.startTime === s.startTime || s.startTime < (prev.endTime || ''))
  })
  return clash ? 'المواعيد متداخلة' : ''
}
export const toSlots = (slots) =>
  slots.map((s) => ({ dayOfWeek: Number(s.dayOfWeek), startTime: hhmm(s.startTime), endTime: hhmm(s.endTime) || null }))

export const toEnglishDigits = (v = '') => v.replace(/[٠-٩۰-۹]/g, (d) => String(d.charCodeAt(0) % 16))
export const normalizePhone = (v = '') => {
  const d = toEnglishDigits(v).replace(/\D/g, '').replace(/^(00)?20(?=1)/, '0')
  return d.length === 10 && d.startsWith('1') ? `0${d}` : d
}

// Re-run over the whole draft after any edit or delete; the backend validates again on submit.
export function revalidate(rows) {
  const count = {}
  rows.forEach((r) => (count[toEnglishDigits(r.nationalId)] = (count[toEnglishDigits(r.nationalId)] ?? 0) + 1))
  return rows.map((r) => {
    if (r.status === 'Existing') return r
    const id = toEnglishDigits(r.nationalId)
    const errors = [
      !r.fullName.trim() && 'الاسم مطلوب',
      !/^\d{14}$/.test(id) && 'الرقم القومي يجب أن يكون 14 رقماً',
      !/^01[0125]\d{8}$/.test(normalizePhone(r.phone)) && 'رقم التليفون غير صحيح',
      count[id] > 1 && 'الرقم القومي مكرر في القائمة',
      ...(r.serverErrors ?? []), // backend rules we can't recheck here; cleared when this row is edited
    ].filter(Boolean)
    return { ...r, errors, status: errors.length ? 'Invalid' : 'New' }
  })
}

export function mergeRows(draft, incoming) {
  const added = incoming.filter((n) => !draft.some((r) =>
    (n.existingStudentId != null && r.existingStudentId === n.existingStudentId) ||
    (n.nationalId?.length === 14 && r.nationalId === n.nationalId)))
  const rows = added.map((n) => ({ ...n, localId: crypto.randomUUID(), fullName: n.fullName ?? '', nationalId: n.nationalId ?? '',
    phone: n.phone ?? '', parentPhone: n.parentPhone ?? '', errors: n.errors ?? [], serverErrors: n.errors ?? [], warnings: n.warnings ?? [] }))
  return { rows: [...draft, ...rows], added: rows.length, skipped: incoming.length - rows.length }
}

export const toStudents = (rows) => rows.map((r) => r.status === 'Existing'
  ? { existingStudentId: Number(r.existingStudentId) }
  : { fullName: r.fullName.trim(), nationalId: toEnglishDigits(r.nationalId), phone: normalizePhone(r.phone),
      parentPhone: r.parentPhone ? normalizePhone(r.parentPhone) : null })

export const WEEK = [6, 0, 1, 2, 3, 4, 5] // Saturday first

// one entry per weekly slot, sorted by start time within each day
export const sessionsByDay = (groups) =>
  WEEK.map((day) => ({
    day,
    sessions: groups
      .flatMap((group) => group.schedules.filter((s) => Number(s.dayOfWeek) === day).map((slot) => ({ group, slot })))
      .sort((a, b) => a.slot.startTime.localeCompare(b.slot.startTime)),
  }))

// attendance codes: digits only (Latin, Arabic or Persian), so a scanned URL never reaches the API
export const normalizeCode = (raw = '') => {
  const code = raw.trim()
  return /^[0-9٠-٩۰-۹]+$/.test(code) ? toEnglishDigits(code) : null
}

// non-blocking hints, mirroring the backend's soft warnings
export function softWarnings({ nationalId = '', parentPhone }) {
  const id = toEnglishDigits(nationalId)
  const out = []
  if (/^\d{14}$/.test(id)) {
    const [century, yy, mm, dd] = [id[0], id.slice(1, 3), id.slice(3, 5), id.slice(5, 7)].map(Number)
    const date = new Date((century === 3 ? 2000 : 1900) + yy, mm - 1, dd)
    if (![2, 3].includes(century) || date.getMonth() !== mm - 1 || date.getDate() !== dd) out.push('تاريخ الميلاد في الرقم القومي غير معتاد، راجعه')
  }
  if (parentPhone && !/^01[0125]\d{8}$/.test(normalizePhone(parentPhone))) out.push('تليفون ولي الأمر يبدو غير صحيح')
  return out
}

// a 409 is either a time clash or a student already enrolled with the same teacher and subject
export const isDuplicateEnrollment = (e) => e.status === 409 && e.message.includes('نفس المدرس')
export const isTimeClash = (e) => e.status === 409 && !isDuplicateEnrollment(e)

export const EARLY_MINUTES = 30
const minutes = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5))
const clock = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

// check-in is open from 30 minutes before a class starts until it ends
export function checkInWindow(schedules, date, now = new Date()) {
  const day = new Date(`${date}T12:00`).getDay()
  const time = now.getHours() * 60 + now.getMinutes()
  const slots = schedules
    .filter((s) => Number(s.dayOfWeek) === day)
    .map((s) => ({ from: Math.max(0, minutes(s.startTime) - EARLY_MINUTES), to: s.endTime ? minutes(s.endTime) : 24 * 60 - 1 }))
    .sort((a, b) => a.from - b.from)
  if (!slots.length || slots.some((s) => time >= s.from && time <= s.to)) return { open: true }
  const next = slots.find((s) => time < s.from)
  return next
    ? { open: false, opensAt: clock(next.from) }
    : { open: false, closedAt: clock(Math.max(...slots.map((s) => s.to))) }
}
