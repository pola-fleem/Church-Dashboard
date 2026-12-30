import { useRef, useState } from 'react'
import FormModal from '../../components/FormModal'
import { api } from '../../lib/api'
import { normalizePhone, revalidate, softWarnings, toEnglishDigits } from '../../lib/groups'
import { Select, keep, useAll } from '../groups/shared'
import { FIELDS, useRegistered } from '../groups/ManualStudent'

// create (no student) or edit. When creating, "save and add another" keeps the form open with the same year.
export default function StudentForm({ student, lockYear, onSaved, onClose }) {
  const initial = { fullName: student?.fullName ?? '', nationalId: student?.nationalId ?? '', phone: student?.phone ?? '',
    parentPhone: student?.parentPhone ?? '', currentAcademicYearId: student?.currentAcademicYearId ?? '' }
  const [form, setForm] = useState(initial)
  const years = useAll('academic-years')
  const again = useRef(false)
  const [added, setAdded] = useState('')
  const registered = useRegistered(form.nationalId, student?.id)
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))

  const submit = async () => {
    const [{ errors }] = revalidate([{ ...form, status: 'New' }])
    if (!form.currentAcademicYearId) errors.push('السنة الدراسية مطلوبة')
    if (errors.length) throw new Error(errors.join(' - '))
    const clean = { fullName: form.fullName.trim(), nationalId: toEnglishDigits(form.nationalId), phone: normalizePhone(form.phone),
      parentPhone: form.parentPhone ? normalizePhone(form.parentPhone) : '', currentAcademicYearId: Number(form.currentAcademicYearId) }
    // create sends null for an empty parent phone; edit sends "" to clear it, and only what changed
    const body = student
      ? Object.fromEntries(Object.entries(clean).filter(([k]) => String(form[k]) !== String(initial[k])))
      : { ...clean, parentPhone: clean.parentPhone || null }
    return api.save('students', student?.id, body)
  }

  return (
    <FormModal title={student ? 'تعديل بيانات الطالب' : 'إضافة طالب'} ready onSubmit={submit} onClose={onClose}
      onSaved={(message, saved) => {
        onSaved(message, saved, again.current)
        if (!again.current) return
        setAdded(`${saved.fullName} - الكود ${saved.code}`)
        setForm({ ...initial, currentAcademicYearId: form.currentAcademicYearId })
      }}
      extra={!student && <button className="btn" onClick={() => { again.current = true }}>حفظ وإضافة آخر</button>}
      onPrimary={() => { again.current = false }}>
      {added && <p role="status" className="rounded-lg bg-brand-soft px-3 py-2 text-sm">تمت إضافة {added}</p>}
      {FIELDS.map(([key, label]) => (
        <label key={key} className="flex flex-col gap-2 text-sm">
          <span>{label}</span>
          <input className="input" required={key !== 'parentPhone'} inputMode={key === 'fullName' ? 'text' : 'numeric'}
            value={form[key]} onChange={(e) => set({ [key]: e.target.value })} />
        </label>
      ))}
      {registered && <p role="status" className="note-warn">{registered}</p>}
      {softWarnings(form).map((t) => <p key={t} className="note-warn">⚠ {t}</p>)}
      <Select label="السنة الدراسية" value={form.currentAcademicYearId} disabled={lockYear}
        options={keep(years?.map((y) => [y.id, y.name]), student && [student.currentAcademicYearId, student.currentAcademicYearName], form.currentAcademicYearId)} onChange={(e) => set({ currentAcademicYearId: e.target.value })} />
      {lockYear && <p className="text-xs text-muted">أزل الطالب من المجموعات المفعلة أولاً لتغيير السنة.</p>}
    </FormModal>
  )
}
