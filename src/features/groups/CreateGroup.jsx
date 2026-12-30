import { getToken } from '../../lib/auth'
import Pager, { usePaged } from '../../components/Pager'
import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import BackButton from '../../components/BackButton'
import { api } from '../../lib/api'
import { mergeRows, revalidate, softWarnings, toSlots, toStudents, isTimeClash } from '../../lib/groups'
import { Badge, Fields, Icon, useToast } from '../../components/ui'
import { FIELDS } from './ManualStudent'
import { GroupFields, StudentPicker, emptyGroup, isComplete } from './shared'


// Kept in memory only (it holds national IDs): survives switching sections, not a refresh.
const blank = { group: emptyGroup, rows: [] }
let draft = blank
window.addEventListener('beforeunload', (e) => {
  if (getToken() && (draft.rows.length || draft.group.name)) e.preventDefault()
})

export default function CreateGroup() {
  const client = useQueryClient()
  const [group, setGroup] = useState(draft.group)
  const [rows, setRows] = useState(draft.rows)
  const latest = useRef(rows) // an upload that finishes late must merge into the current rows
  latest.current = rows
  useEffect(() => {
    draft = { group, rows }
  }, [group, rows])
  const [busy, setBusy] = useState(false)
  const [toast, show] = useToast()
  const [failure, setFailure] = useState('')
  const [conflict, setConflict] = useState('')
  const [picking, setPicking] = useState(false)
  const [result, setResult] = useState(null)
  const paged = usePaged(rows)
  const invalid = rows.filter((r) => r.status === 'Invalid').length
  const hasExisting = rows.some((r) => r.status === 'Existing')

  const append = (incoming) => {
    const merged = mergeRows(latest.current, incoming)
    setRows(merged.rows)
    if (merged.added) paged.setPage(Math.floor(latest.current.length / 10) + 1) // show the first new row
    show(`تم إضافة ${merged.added} طالب، وتم تجاهل ${merged.skipped} مضافين بالفعل`)
  }
  const upload = async (e) => {
    const [file] = e.target.files
    e.target.value = ''
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.xlsx') || file.size > 5 * 1024 * 1024) return show('الملف يجب أن يكون xlsx وأقل من 5 ميجا', true)
    const body = new FormData()
    body.append('file', file)
    setBusy(true)
    try { append((await api.send('POST', 'groups/students/import-preview', body)).data.students) } catch (err) { show(err.message, true) }
    setBusy(false)
  }
  const edit = (localId, key, v) => setRows(revalidate(rows.map((r) => (r.localId === localId ? { ...r, [key]: v, warnings: [], serverErrors: [] } : r))))
  // deleting a duplicate also clears the backend's complaint on its twin
  const removeRow = (row) => setRows(revalidate(rows.filter((x) => x.localId !== row.localId)
    .map((x) => (row.nationalId && x.nationalId === row.nationalId ? { ...x, serverErrors: [] } : x))))
  const submit = async () => {
    setBusy(true)
    setFailure('')
    try {
      const res = await api.send('POST', 'groups', {
        name: group.name.trim(), termName: group.termName.trim() || null, gradeSubjectId: Number(group.gradeSubjectId),
        teacherId: Number(group.teacherId), schedules: toSlots(group.schedules), students: toStudents(rows),
      })
      draft = blank
      setResult(res.data); setRows([]); setGroup(emptyGroup); show(res.message); client.invalidateQueries()
    } catch (err) {
      setFailure(err.message)
      if (isTimeClash(err)) setConflict(JSON.stringify(group.schedules))
    }
    setBusy(false)
  }

  if (result)
    return (
      <section className="space-y-3">
        <h1 className="text-2xl font-bold">تم إنشاء المجموعة</h1>
        <p>الإجمالي: {result.summary.totalStudentsInGroup} · طلاب مسجلين من قبل: {result.summary.existingLinkedCount} · جدد: {result.summary.newlyCreatedCount}</p>
        <div className="flex gap-2">
          <Link className="btn" to={`/groups/${result.groupId}`}>فتح المجموعة</Link>
          <Link className="btn" to="/students">كروت QR في صفحة الطلاب</Link>
        </div>
      </section>
    )

  return (
    <section className="space-y-4 text-sm">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-bold">إنشاء مجموعة</h1><BackButton fallback="/groups" /></div>
      <GroupFields conflict={conflict} value={group} onChange={setGroup} confirmYear={hasExisting && 'في القائمة طلاب مسجلين، وتغيير السنة قد يرفضهم. متابعة؟'} />
      <div className="flex flex-wrap items-center gap-2">
        <label className="btn focus-within:shadow-md">رفع ملف Excel<input type="file" accept=".xlsx" className="sr-only" disabled={busy} onChange={upload} /></label>
        <button className="btn" disabled={!group.yearId} title={group.yearId ? '' : 'اختر السنة الدراسية أولاً'} onClick={() => setPicking(true)}>بحث عن طالب مسجل</button>
        <span className="text-muted">الإجمالي {rows.length} · جديد {rows.filter((r) => r.status === 'New').length} · موجود {rows.filter((r) => r.status === 'Existing').length}
          {' '}· <b className={invalid ? 'text-danger' : ''}>خطأ {invalid}</b> · تنبيهات {rows.filter((r) => r.warnings.length).length}</span>
      </div>
      <ul className="space-y-2">
        {paged.shown.map((r) => (
          <li key={r.localId} className={`space-y-2 rounded-xl border bg-surface p-3 ${r.status === 'Invalid' ? 'border-danger' : 'border-line'}`}>
            <div className="flex justify-between">
              <Badge tone={r.status === 'Invalid' ? 'bad' : r.status === 'New' ? 'off' : 'ok'}>{r.status === 'Existing' ? `موجود (كود ${r.existingStudentCode})` : r.status === 'New' ? 'جديد' : 'خطأ'}</Badge>
              <button className="btn" aria-label="إزالة" onClick={() => removeRow(r)}><Icon name="trash" /></button>
            </div>
            {r.status === 'Existing' ? <Fields items={[['الاسم', r.existingStudentName], ['التليفون', r.existingStudentPhone]]} /> : (
              <div className="grid gap-2 sm:grid-cols-4">
                {FIELDS.map(([key, label]) => <input key={key} className="input" aria-label={label} placeholder={label} value={r[key]} onChange={(e) => edit(r.localId, key, e.target.value)} />)}
              </div>
            )}
            {r.errors.map((t) => <p key={t} className="note-error">{t}</p>)}
            {(r.warnings.length ? r.warnings : softWarnings(r)).map((t) => <p key={t} className="note-warn">⚠ {t}</p>)}
          </li>
        ))}
      </ul>
      <Pager page={paged.page} pages={paged.pages} onPage={paged.setPage} />
      {invalid > 0 && paged.pages > 1 && (
        <button className="btn text-danger" onClick={() => paged.setPage(Math.floor(rows.findIndex((r) => r.status === 'Invalid') / 10) + 1)}>اذهب لأول خطأ</button>
      )}
      {!rows.length && <p className="rounded-xl border border-dashed border-line p-6 text-center text-muted">ارفع ملف Excel أو ابحث عن طالب مسجل. يمكنك أيضاً إنشاء المجموعة بدون طلاب.</p>}
      {failure && <p role="alert" className="note-error">{failure}</p>}
      <button className="btn-primary" disabled={busy || invalid > 0 || !isComplete(group)} onClick={submit}>{busy ? 'جارٍ التنفيذ...' : 'إنشاء المجموعة'}</button>
      {toast}
      {picking && <StudentPicker yearId={group.yearId} onClose={() => setPicking(false)}
        onPick={(list) => append(list.map((s) => ({ status: 'Existing', existingStudentId: s.id, existingStudentCode: s.code,
          existingStudentName: s.fullName, existingStudentPhone: s.phone, fullName: s.fullName, nationalId: s.nationalId })))} />}
    </section>
  )
}
