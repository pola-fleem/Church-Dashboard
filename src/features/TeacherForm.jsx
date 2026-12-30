import { separated } from '../components/ui'
import { useEffect, useState } from 'react'
import FormModal from '../components/FormModal'
import { api } from '../lib/api'
import { teacherPayload } from '../lib/payload'

const label = (subject, year) => `${subject} - ${year}`

export default function TeacherForm({ id, onClose, onSaved }) {
  const [form, setForm] = useState(null)
  const [subjects, setSubjects] = useState([])
  const [subject, setSubject] = useState(null) // selected subject with its years
  const [subjectId, setSubjectId] = useState('')
  const [error, setError] = useState('')
  const [yearsError, setYearsError] = useState('')

  useEffect(() => {
    Promise.all([api.getAll('subjects'), id && api.get(`teachers/${id}/grade-subjects`)])
      .then(([list, teacher]) => {
        setSubjects(list)
        setForm({
          initialIds: teacher ? teacher.gradeSubjects.map((g) => g.gradeSubjectId) : null,
          fullName: teacher?.fullName ?? '',
          phone: teacher?.phone ?? '',
          picked: Object.fromEntries(
            (teacher?.gradeSubjects ?? []).map((g) => [g.gradeSubjectId, label(g.subjectName, g.academicYearName)]),
          ),
        })
      })
      .catch((e) => setError(e.message))
  }, [id])

  useEffect(() => {
    setSubject(null)
    setYearsError('')
    if (!subjectId) return
    const controller = new AbortController()
    api.get(`subjects/${subjectId}/academic-years`, { onlyAssigned: true }, controller.signal)
      .then(setSubject)
      .catch((e) => e.name !== 'AbortError' && setYearsError(e.message))
    return () => controller.abort()
  }, [subjectId])

  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const toggle = (gsId, text) => {
    const picked = { ...form.picked }
    if (picked[gsId]) delete picked[gsId]
    else picked[gsId] = text
    set({ picked })
  }
  const submit = () => api.save('teachers', id, teacherPayload(form))

  return (
    <FormModal title={id ? 'تعديل مدرس' : 'إضافة مدرس'} ready={!!form} error={error}
      onSubmit={submit} onSaved={onSaved} onClose={onClose}>
      {form && (
        <>
          <input className="input" autoFocus required aria-label="اسم المدرس" maxLength={150} placeholder="اسم المدرس" value={form.fullName}
            onChange={(e) => set({ fullName: e.target.value })} />
          <input className="input" type="tel" required pattern=".*\S.*" maxLength={20} aria-label="رقم الموبايل" placeholder="رقم الموبايل" value={form.phone}
            onChange={(e) => set({ phone: e.target.value })} />
          <select className="input" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
            <option value="" disabled hidden>اختر مادة</option>
            {separated(subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>))}
          </select>
          {yearsError && <p role="alert" className="note-error">{yearsError}</p>}
          {subject && !subject.academicYears.length && <p className="text-sm text-muted">هذه المادة غير مرتبطة بأي سنة.</p>}
          <div className="grid grid-cols-2 gap-2 text-sm">
            {subject?.academicYears.map((y) => (
              <label key={y.gradeSubjectId} className="choice">
                <input type="checkbox" checked={!!form.picked[y.gradeSubjectId]}
                  onChange={() => toggle(y.gradeSubjectId, label(subject.name, y.academicYearName))} /> {y.academicYearName}
              </label>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {Object.entries(form.picked).map(([gsId, text]) => (
              <button type="button" key={gsId} className="btn" onClick={() => toggle(gsId, text)}>{text} ×</button>
            ))}
          </div>
        </>
      )}
    </FormModal>
  )
}
