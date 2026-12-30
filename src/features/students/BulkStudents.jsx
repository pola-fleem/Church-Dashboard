import { getToken } from '../../lib/auth'
import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import BackButton from '../../components/BackButton'
import Pager, { usePaged } from '../../components/Pager'
import { Badge, Icon, useToast } from '../../components/ui'
import { api } from '../../lib/api'
import { mergeRows, revalidate, softWarnings, toStudents } from '../../lib/groups'
import ManualStudent, { FIELDS } from '../groups/ManualStudent'
import { QrCards, Select, useAll } from '../groups/shared'

const MAX = 200
const blank = { yearId: '', rows: [], skipped: [] }
let draft = blank // memory only: survives switching sections
window.addEventListener('beforeunload', (e) => getToken() && draft.rows.length && e.preventDefault())

export default function BulkStudents() {
  const client = useQueryClient()
  const years = useAll('academic-years')
  const [yearId, setYearId] = useState(draft.yearId)
  const [rows, setRows] = useState(draft.rows)
  const [skipped, setSkipped] = useState(draft.skipped)
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  const [typing, setTyping] = useState(false)
  const [cards, setCards] = useState(false)
  const [toast, show] = useToast()
  const latest = useRef(rows)
  latest.current = rows
  useEffect(() => { draft = { yearId, rows, skipped } }, [yearId, rows, skipped])
  const paged = usePaged(rows)
  const invalid = rows.filter((r) => r.status === 'Invalid').length
  const full = rows.length >= MAX
  const mismatches = skipped.filter((s) => s.hasNameMismatch).length

  const upload = async (e) => {
    const [file] = e.target.files
    e.target.value = ''
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.xlsx') || file.size > 5 * 1024 * 1024) return show('الملف يجب أن يكون xlsx وأقل من 5 ميجا', true)
    const body = new FormData()
    body.append('file', file)
    setBusy(true)
    try {
      const { data } = await api.send('POST', 'students/bulk/import-preview', body)
      const merged = mergeRows(latest.current, data.students)
      if (merged.rows.length > MAX) show(`الإجمالي سيصبح ${merged.rows.length} والحد الأقصى ${MAX} طالب`, true)
      else {
        setRows(revalidate(merged.rows))
        setSkipped((old) => [...new Map([...old, ...data.skippedStudents].map((s) => [s.nationalId, s])).values()])
        show(`أضيف ${merged.added}، مكرر ${merged.skipped}، مسجل من قبل ${data.skippedStudents.length}`)
      }
    } catch (err) { show(err.message, true) }
    setBusy(false)
  }
  const edit = (localId, key, v) => setRows(revalidate(rows.map((r) => (r.localId === localId ? { ...r, [key]: v, warnings: [], serverErrors: [] } : r))))
  const submit = async () => {
    setBusy(true)
    try {
      const res = await api.send('POST', 'students/bulk', {
        currentAcademicYearId: Number(yearId), students: toStudents(rows.map((r) => ({ ...r, status: 'New' }))),
      })
      draft = blank
      setResult(res); setRows([]); setSkipped([]); client.invalidateQueries()
    } catch (err) { show(err.message, true) }
    setBusy(false)
  }

  if (result) {
    const { summary, addedStudents, skippedStudents } = result.data
    return (
      <section className="space-y-3 text-sm">
        <BackButton fallback="/students" />
        <h1 className="text-2xl font-bold">{result.message}</h1>
        <p>المرسل {summary.totalReceived} · المضاف {summary.addedCount} · المتخطى {summary.skippedExistingCount} · اختلاف أسماء {summary.skippedNameMismatchCount}</p>
        {!!addedStudents.length && <button className="btn-primary" onClick={() => setCards(true)}>طباعة كروت QR للطلاب الجدد</button>}
        <ul>{addedStudents.map((s) => <li key={s.code}>{s.fullName} - الكود {s.code}</li>)}</ul>
        {skippedStudents.map((s) => <p key={s.nationalId} className={s.hasNameMismatch ? 'note-warn' : 'text-muted'}>متخطى: {s.fullName} (مسجل باسم {s.existingStudentName}، كود {s.existingStudentCode}) {s.warnings.join(' ')}</p>)}
        {cards && <QrCards students={addedStudents} onClose={() => setCards(false)} />}
      </section>
    )
  }

  return (
    <section className="space-y-4 text-sm">
      <BackButton fallback="/students" />
      <h1 className="text-2xl font-bold">إضافة دفعة طلاب</h1>
      <p className="rounded-lg bg-brand-soft p-3">الحد الأقصى {MAX} طالب في المرة الواحدة. الآن في الجدول: {rows.length} / {MAX} · أخطاء {invalid} · متخطى {skipped.length}</p>
      <div className="max-w-xs"><Select label="السنة الدراسية" value={yearId} options={years?.map((y) => [y.id, y.name])} onChange={(e) => setYearId(e.target.value)} /></div>
      <div className="flex flex-wrap gap-2">
        <button className="btn-primary" disabled={!yearId || full} onClick={() => setTyping(true)}><Icon name="plus" />إضافة طالب يدوياً</button>
        <label className="btn">رفع ملف Excel<input type="file" accept=".xlsx" className="sr-only" disabled={!yearId || busy} onChange={upload} /></label>
      </div>
      {!!mismatches && <p className="note-warn">انتبه: {mismatches} طالب رقمهم القومي مسجل باسم مختلف.</p>}
      {!!skipped.length && (
        <details>
          <summary>عرض الأسماء المتخطاة ({skipped.length})</summary>
          {skipped.map((s) => <p key={s.nationalId}>{s.fullName} - مسجل باسم {s.existingStudentName} (كود {s.existingStudentCode})</p>)}
        </details>
      )}
      <ul className="space-y-2">
        {paged.shown.map((r) => (
          <li key={r.localId} className={`space-y-2 rounded-xl border bg-surface p-3 ${r.status === 'Invalid' ? 'border-danger' : 'border-line'}`}>
            <div className="flex justify-between">
              <Badge tone={r.status === 'Invalid' ? 'bad' : 'ok'}>{r.status === 'Invalid' ? 'خطأ' : 'جديد'}</Badge>
              <button className="btn" aria-label="إزالة" onClick={() => setRows(revalidate(rows.filter((x) => x.localId !== r.localId)))}><Icon name="trash" /></button>
            </div>
            <div className="grid gap-2 sm:grid-cols-4">
              {FIELDS.map(([key, label]) => <input key={key} className="input" aria-label={label} placeholder={label} value={r[key]} onChange={(e) => edit(r.localId, key, e.target.value)} />)}
            </div>
            {r.errors.map((t) => <p key={t} className="note-error">{t}</p>)}
            {(r.warnings.length ? r.warnings : softWarnings(r)).map((t) => <p key={t} className="note-warn">⚠ {t}</p>)}
          </li>
        ))}
      </ul>
      <Pager page={paged.page} pages={paged.pages} onPage={paged.setPage} />
      <button className="btn-primary" disabled={busy || !yearId || !rows.length || rows.length > MAX || invalid > 0} onClick={submit}>{busy ? 'جارٍ التنفيذ...' : 'حفظ الطلاب'}</button>
      {typing && <ManualStudent rows={rows} onClose={() => setTyping(false)} onAdd={(row) => { setRows((r) => (r.length < MAX ? [...r, row] : r)); paged.setPage(Math.floor(rows.length / 10) + 1) }} />}
      {toast}
    </section>
  )
}
