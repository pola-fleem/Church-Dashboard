import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import BackButton from '../../components/BackButton'
import { Badge, Fields, Icon, Skeleton, useConfirm, useToast } from '../../components/ui'
import { api } from '../../lib/api'
import { formatSlot } from '../../lib/groups'
import { QrCards, useGet } from '../groups/shared'
import StudentForm from './StudentForm'

export default function StudentDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const client = useQueryClient()
  const { data: s, error } = useGet(`students/${id}/groups`, { includeInactiveGroups: true })
  const [editing, setEditing] = useState(false)
  const [card, setCard] = useState(false)
  const [busy, setBusy] = useState(false)
  const [confirmDialog, ask] = useConfirm()
  const [toast, show] = useToast()

  if (!s && !error) return <Skeleton />
  if (!s) return <p role="alert" className="note-error">{error.message} <BackButton fallback="/students" /></p>

  const run = async (action, after) => {
    setBusy(true)
    try {
      show((await action()).message)
      if (after) after()
      else client.invalidateQueries()
    } catch (e) { show(e.message, true) }
    setBusy(false)
  }
  const remove = async () => {
    const text = `سيتم حذف الطالب (${s.fullName} - كود ${s.code}) نهائياً، وإزالته من (${s.groups.length}) مجموعة، ومسح سجل حضوره بالكامل. كارت الـ QR سيتوقف ولا يمكن التراجع.`
    if (await ask('حذف نهائي', text, 'حذف نهائي'))
      run(() => api.remove('students', s.id), () => { client.removeQueries({ queryKey: [`students/${id}/groups`] }); client.invalidateQueries(); navigate('/students', { replace: true }) })
  }
  const leave = async (g) =>
    (await ask('إزالة من المجموعة', `إزالة الطالب من "${g.name}"؟`, 'إزالة')) && run(() => api.remove(`groups/${g.id}/students`, s.id))

  return (
    <section className="space-y-4">
      <BackButton fallback="/students" />
      <div className="space-y-3 rounded-xl border border-line bg-surface p-4">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold">{s.fullName}</h1>
          <Badge tone={s.isActive ? 'ok' : 'off'}>{s.isActive ? 'نشط' : 'موقوف'}</Badge>
        </div>
        <Fields items={[['الكود', s.code], ['السنة الدراسية', s.currentAcademicYearName], ['الرقم القومي', s.nationalId], ['التليفون', s.phone],
          ['تليفون ولي الأمر', s.parentPhone], ['تاريخ التسجيل', new Date(s.createdAt).toLocaleDateString('ar-EG')]]} />
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" onClick={() => setCard(true)}>طباعة كارت QR</button>
          <Link className="btn" to={`/students/${s.id}/attendance`}>عرض سجل الحضور</Link>
          <button className="btn" onClick={() => setEditing(true)}><Icon name="edit" />تعديل</button>
          <button className="btn" disabled={busy} onClick={() => run(() => api.save('students', s.id, { isActive: !s.isActive }))}>{s.isActive ? 'إيقاف' : 'إعادة تفعيل'}</button>
          <button className="btn text-danger" disabled={busy} onClick={remove}><Icon name="trash" />حذف نهائي</button>
        </div>
      </div>
      <h2 className="text-lg font-bold">المجموعات ({s.groups.length})</h2>
      {!s.groups.length && <p className="text-muted">الطالب غير مشترك في أي مجموعة.</p>}
      <ul className="space-y-3">
        {s.groups.map((g) => (
          <li key={g.id} className="space-y-3 rounded-xl border border-line bg-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link to={`/groups/${g.id}`} className="text-base font-bold text-accent">{g.name}{!g.isActive && ' (غير مفعلة)'}</Link>
              <div className="flex gap-2">
                <Link className="btn" to={`/students/${s.id}/attendance?groupId=${g.id}`}>سجل الحضور</Link>
                <button className="btn text-danger" disabled={busy} onClick={() => leave(g)}>إزالة</button>
              </div>
            </div>
            <Fields items={[['السنة الدراسية', g.academicYearName], ['المادة', g.subjectName], ['المدرس', g.teacherName], ['الترم', g.termName], ['المواعيد', g.schedules.map(formatSlot).join('، ')]]} />
          </li>
        ))}
      </ul>
      {editing && <StudentForm student={s} lockYear={s.groups.some((g) => g.isActive)} onClose={() => setEditing(false)}
        onSaved={(message) => { setEditing(false); show(message); client.invalidateQueries() }} />}
      {card && <QrCards students={[s]} onClose={() => setCard(false)} />}
      {confirmDialog}{toast}
    </section>
  )
}
