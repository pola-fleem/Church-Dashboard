import Transfer from './Transfer'
import ExportButton from '../../components/ExportButton'
import Pager, { usePaged } from '../../components/Pager'
import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import BackButton from '../../components/BackButton'
import FormModal from '../../components/FormModal'
import { api } from '../../lib/api'
import { formatSlot, hhmm, toSlots, isTimeClash } from '../../lib/groups'
import { Badge, Fields, Icon, Skeleton, useConfirm, useToast } from '../../components/ui'
import { GroupFields, Select, StudentPicker, isComplete, useAll, useGet } from './shared'

function EditGroup({ group: g, onClose, onSaved }) {
  const initial = { name: g.name, termName: g.termName ?? '', yearId: g.academicYearId, gradeSubjectId: g.gradeSubjectId, teacherId: g.teacherId,
    schedules: g.schedules.map((s) => ({ dayOfWeek: s.dayOfWeek, startTime: hhmm(s.startTime), endTime: hhmm(s.endTime) })) }
  const [form, setForm] = useState(initial)
  const [conflict, setConflict] = useState('')
  const submit = () => {
    const changed = (k) => String(form[k]) !== String(initial[k])
    return api.save('groups', g.id, {
      ...(changed('name') && { name: form.name.trim() }),
      ...(changed('termName') && { termName: form.termName.trim() }),
      ...(changed('gradeSubjectId') && { gradeSubjectId: Number(form.gradeSubjectId) }),
      ...(changed('teacherId') && { teacherId: Number(form.teacherId) }),
      ...(JSON.stringify(form.schedules) !== JSON.stringify(initial.schedules) && { schedules: toSlots(form.schedules) }),
    })
  }
  return (
    <FormModal title="تعديل المجموعة" ready onSubmit={async () => {
      if (!isComplete(form)) throw new Error('أكمل بيانات المجموعة')
      try {
        return await submit()
      } catch (e) {
        if (isTimeClash(e)) setConflict(JSON.stringify(form.schedules))
        throw e
      }
    }} onSaved={onSaved} onClose={onClose}>
      <GroupFields conflict={conflict} value={form} onChange={setForm} lockYear={g.studentsCount > 0}
        saved={{ year: [g.academicYearId, g.academicYearName], subject: [g.gradeSubjectId, g.subjectName], teacher: [g.teacherId, g.teacherName] }} />
    </FormModal>
  )
}

export default function GroupDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const client = useQueryClient()
  const { data: g, error } = useGet(`groups/${id}`)
  const { state } = useLocation()
  const [modal, setModal] = useState(state?.edit ? 'edit' : '')
  const [confirmDialog, ask] = useConfirm()
  const [toast, show] = useToast()
  const [busy, setBusy] = useState(false)
  const [moving, setMoving] = useState(null)

  const paged = usePaged(g?.students)
  if (!g && !error) return <Skeleton />
  if (!g) return <p role="alert" className="note-error">{error.message} <BackButton fallback="/groups" /></p>

  const done = (message) => { show(message); setModal(''); client.invalidateQueries() }
  const run = async (action, after) => {
    setBusy(true)
    try { done((await action()).message); after?.() } catch (e) {
      show(e.message, true)
      setBusy(false)
      return e
    }
    setBusy(false)
  }
  const toggle = async () => {
    if (g.isActive && !(await ask('تعطيل المجموعة', 'سيصبح معاد المدرس متاحاً لمجموعة أخرى.', 'تعطيل'))) return
    const e = await run(() => api.save('groups', g.id, { isActive: !g.isActive }))
    if (e && isTimeClash(e) && !g.isActive && (await ask('تعارض في المواعيد', e.message, 'تعديل الموعد', false))) setModal('edit')
  }
  const remove = async () =>
    (await ask('حذف المجموعة', `سيتم حذف "${g.name}" نهائياً.`, 'حذف')) && run(() => api.remove('groups', g.id), () => navigate('/groups'))
  const removeStudent = async (s) =>
    (await ask('إزالة الطالب', `إزالة ${s.fullName} (${s.code}) من المجموعة؟ بياناته وكوده لن تُحذف.`, 'إزالة')) &&
    run(() => api.remove(`groups/${g.id}/students`, s.studentId))

  return (
    <section className="space-y-4 text-sm">
      <BackButton fallback="/groups" />
      <div className="space-y-2 rounded-xl border border-line bg-surface p-4">
        <h1 className="text-2xl font-bold">{g.name} <Badge tone={g.isActive ? 'ok' : 'off'}>{g.isActive ? 'نشطة' : 'غير مفعلة'}</Badge></h1>
        <Fields items={[['السنة الدراسية', g.academicYearName], ['المادة', g.subjectName], ['الترم', g.termName],
          ['المدرس', g.teacherName], ['تليفون المدرس', g.teacherPhone], ['المواعيد', g.schedules.map(formatSlot).join('، ')]]} />
        <div className="flex flex-wrap gap-2">
          <button className="btn" onClick={() => setModal('edit')}><Icon name="edit" />تعديل</button>
          <ExportButton groupId={g.id} onError={(m) => show(m, true)} />
          <button className="btn" disabled={busy} onClick={toggle}>{g.isActive ? 'تعطيل' : 'إعادة تفعيل'}</button>
          <button className="btn text-danger" disabled={busy} onClick={remove}>حذف</button>
        </div>
      </div>
      <div className="space-y-3 rounded-xl border border-line bg-surface p-4">
        <div className="flex flex-wrap justify-between gap-2">
          <h2 className="text-lg font-bold">الطلاب ({g.studentsCount})</h2>
          <div className="flex flex-wrap gap-2">
            <button className="btn-primary" disabled={!g.isActive} title={g.isActive ? '' : 'فعّل المجموعة أولاً'} onClick={() => setModal('add')}><Icon name="plus" />إضافة طالب</button>
          </div>
        </div>
        <ul className="divide-y divide-line">
          {paged.shown.map((s) => (
            <li key={s.studentId} className="flex flex-wrap items-start justify-between gap-3 py-3">
              <div className="min-w-0 flex-1 basis-64 space-y-2">
                <b className="text-base">{s.fullName}</b>
                <Fields items={[['الكود', s.code], ['التليفون', s.phone], ['تليفون ولي الأمر', s.parentPhone],
                  ['الرقم القومي', s.nationalId], ['تاريخ الانضمام', new Date(s.joinedAt).toLocaleDateString('ar-EG')]]} />
              </div>
              <div className="flex gap-1">
                <Link className="btn" to={`/students/${s.studentId}/attendance?groupId=${g.id}`}>سجل الحضور</Link>
                <button className="btn" disabled={busy} onClick={() => setMoving(s)}>نقل</button>
                <button className="btn text-danger" disabled={busy} onClick={() => removeStudent(s)}>إزالة</button>
              </div>
            </li>
          ))}
        </ul>
        <Pager page={paged.page} pages={paged.pages} onPage={paged.setPage} />
        {!g.students.length && <p className="text-muted">لا يوجد طلاب بعد.</p>}
      </div>
      {modal === 'edit' && <EditGroup group={g} onClose={() => setModal('')} onSaved={done} />}
      {modal === 'add' && <StudentPicker yearId={g.academicYearId} excludeGroupId={g.id} onClose={() => setModal('')}
        onPick={async (list) => done((await api.send('POST', `groups/${g.id}/students`, { studentIds: list.map((s) => Number(s.id)) })).message)} />}
      {confirmDialog}{toast}
      {moving && <Transfer group={g} student={moving} onClose={() => setMoving(null)}
        onDone={(message, missing) => { setMoving(null); show(message, missing); client.invalidateQueries() }} />}
    </section>
  )
}
