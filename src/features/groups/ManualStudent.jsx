import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../../lib/api'
import { Dialog } from '../../components/ui'
import { revalidate, softWarnings, toEnglishDigits } from '../../lib/groups'

const empty = { fullName: '', nationalId: '', phone: '', parentPhone: '' }
export const FIELDS = [['fullName', 'الاسم'], ['nationalId', 'الرقم القومي'], ['phone', 'التليفون'], ['parentPhone', 'تليفون ولي الأمر (اختياري)']]

export function useRegistered(nationalId, ownId) {
  const id = toEnglishDigits(nationalId)
  const { data } = useQuery({
    queryKey: ['registered', id],
    queryFn: ({ signal }) => api.get('students', { search: id, includeInactive: true, pageSize: 10 }, signal),
    enabled: /^\d{14}$/.test(id),
  })
  const match = data?.items.find((s) => s.nationalId === id && s.id !== ownId)
  return match ? `الرقم القومي مسجل بالفعل باسم ${match.fullName} (كود ${match.code})` : ''
}

export default function ManualStudent({ rows, onAdd, onClose }) {
  const [form, setForm] = useState(empty)
  const [errors, setErrors] = useState([])
  const registered = useRegistered(form.nationalId)
  const submit = (e) => {
    e.preventDefault()
    const row = { ...form, localId: crypto.randomUUID(), status: 'New', errors: [], warnings: [], serverErrors: [] }
    const checked = revalidate([...rows, row]).at(-1) // also catches a national ID already in the draft
    if (checked.errors.length) return setErrors(checked.errors)
    onAdd(checked)
    setForm(empty) // stay open for the next student
    setErrors([])
  }

  return (
    <Dialog title="إضافة طالب يدوياً" onClose={onClose}>
      <form onSubmit={submit} className="space-y-3 text-sm">
        {FIELDS.map(([key, label], i) => (
          <label key={key} className="flex flex-col gap-2">
            <span>{label}</span>
            <input className="input" autoFocus={!i} required={key !== 'parentPhone'} inputMode={i ? 'numeric' : 'text'} value={form[key]}
              onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
          </label>
        ))}
        {registered && <p role="status" className="note-warn">{registered}</p>}
        {softWarnings(form).map((t) => <p key={t} className="note-warn">⚠ {t}</p>)}
        {errors.map((t) => <p key={t} role="alert" className="note-error">{t}</p>)}
        <div className="flex gap-2">
          <button className="btn-primary">إضافة للقائمة</button>
          <button type="button" className="btn" onClick={onClose}>إغلاق</button>
        </div>
      </form>
    </Dialog>
  )
}
