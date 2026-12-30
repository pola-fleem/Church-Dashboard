import { useEffect, useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { QRCodeSVG } from 'qrcode.react'
import { api } from '../../lib/api'
import { DAYS, scheduleError } from '../../lib/groups'
import Pager from '../../components/Pager'
import { Dialog, useConfirm, separated } from '../../components/ui'

export function useGet(path, params, enabled = true) {
  return useQuery({ queryKey: [path, params], queryFn: ({ signal }) => api.get(path, params, signal), enabled, placeholderData: params?.pageNumber ? keepPreviousData : undefined })
}

// every page of a list, for dropdowns
export function useAllQuery(path, params, enabled = true) {
  return useQuery({ queryKey: ['all', path, params], queryFn: ({ signal }) => api.getAll(path, params, signal), enabled })
}
export const useAll = (...args) => useAllQuery(...args).data

// keeps a saved choice visible when it is no longer in the list (deactivated or unassigned)
export const keep = (options, saved, value) =>
  options && saved && String(saved[0]) === String(value) && !options.some(([id]) => String(id) === String(value))
    ? [...options, [saved[0], `${saved[1]} (غير متاح)`]] : options

// The title sits above the list, never inside its options. `all` adds a real "الكل" choice for filters.
export const Select = ({ label, all, options = [], ...props }) => (
  <label className="flex flex-col gap-2 text-sm">
    <span>{label}</span>
    <select className="input" aria-label={label} {...props}>
      <option value="" hidden={!all} disabled={!all}>{all ? 'الكل' : 'اختر'}</option>
      {all && options.length > 0 && <hr />}
      {separated(options.map(([v, t]) => <option key={v} value={v}>{t}</option>))}
    </select>
  </label>
)

export const emptyGroup = { name: '', termName: '', yearId: '', gradeSubjectId: '', teacherId: '', schedules: [{ dayOfWeek: 6, startTime: '', endTime: '' }] }
export const isComplete = (g) => !!g.name.trim() && !!g.gradeSubjectId && !!g.teacherId && !scheduleError(g.schedules)

export function GroupFields({ value: g, onChange, lockYear, confirmYear, saved = {}, conflict }) {
  const [confirmDialog, ask] = useConfirm()
  const set = (patch) => onChange({ ...g, ...patch })
  const years = useAll('academic-years')
  const subjectsQuery = useGet(`academic-years/${g.yearId}/subjects`, { onlyAssigned: true }, !!g.yearId)
  const subjects = subjectsQuery.data?.subjects
  const teachers = useAll('teachers', { gradeSubjectId: g.gradeSubjectId }, !!g.gradeSubjectId)
  const slot = (i, patch) => set({ schedules: g.schedules.map((s, j) => (i === j ? { ...s, ...patch } : s)) })

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <input className="input" aria-label="اسم المجموعة" placeholder="اسم المجموعة" maxLength={100} value={g.name} onChange={(e) => set({ name: e.target.value })} />
        <input className="input" aria-label="الترم" dir={g.termName ? 'auto' : undefined} placeholder="الترم (اختياري)" maxLength={50} value={g.termName} onChange={(e) => set({ termName: e.target.value })} />
        <Select label="السنة الدراسية" value={g.yearId} disabled={lockYear} options={keep(years?.map((y) => [y.id, y.name]), saved.year, g.yearId)}
          onChange={async (e) => {
            const yearId = e.target.value
            if (!confirmYear || (await ask('تغيير السنة', confirmYear, 'متابعة', false))) set({ yearId, gradeSubjectId: '', teacherId: '' })
          }} />
        {confirmDialog}
        <Select label={!g.yearId ? 'المادة (اختر السنة أولاً)' : 'المادة'} value={g.gradeSubjectId} disabled={!g.yearId} options={keep(subjects?.map((s) => [s.gradeSubjectId, s.subjectName]), saved.subject, g.gradeSubjectId)}
          onChange={(e) => set({ gradeSubjectId: e.target.value, teacherId: '' })} />
        <Select label={!g.gradeSubjectId ? 'المدرس (اختر المادة أولاً)' : 'المدرس'} value={g.teacherId} disabled={!g.gradeSubjectId} options={keep(teachers?.map((t) => [t.id, t.fullName]), saved.teacher, g.teacherId)}
          onChange={(e) => set({ teacherId: e.target.value })} />
      </div>
      {subjectsQuery.error && <p role="alert" className="note-error">{subjectsQuery.error.message}</p>}
      {subjects && !subjects.length && <p className="note-warn">لا توجد مواد مرتبطة بهذه السنة. اربط مادة من صفحة السنوات الدراسية.</p>}
      {teachers && !teachers.length && <p className="note-warn">لا يوجد مدرس لهذه المادة. أضفها لمدرس من صفحة المدرسين.</p>}
      {lockYear && <p className="text-xs text-muted">أزل الطلاب أولاً لتغيير السنة الدراسية.</p>}
      <fieldset className={`space-y-2 rounded-xl border bg-surface p-3 ${conflict === JSON.stringify(g.schedules) ? 'border-2 border-danger' : 'border-line'}`}>
        <legend className="px-1 font-bold">المواعيد الأسبوعية</legend>
        {g.schedules.map((s, i) => (
          <div key={i} className="grid grid-cols-2 items-end gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
            <label className="col-span-2 flex flex-col gap-2 text-sm sm:col-span-1">
              <span>اليوم</span>
              <select className="input" aria-label="اليوم" value={s.dayOfWeek} onChange={(e) => slot(i, { dayOfWeek: Number(e.target.value) })}>
                {separated(DAYS.map((d, v) => <option key={d} value={v}>{d}</option>))}
              </select>
            </label>
            {[['startTime', 'من'], ['endTime', 'إلى (اختياري)']].map(([key, text]) => (
              <label key={key} className="flex flex-col gap-2 text-sm">
                <span>{text}</span>
                <input type="time" className="input" aria-label={text} value={s[key]} onChange={(e) => slot(i, { [key]: e.target.value })} />
              </label>
            ))}
            {g.schedules.length > 1 && <button type="button" className="btn text-danger" onClick={() => set({ schedules: g.schedules.filter((_, j) => j !== i) })}>حذف</button>}
          </div>
        ))}
        <button type="button" className="btn" onClick={() => set({ schedules: [...g.schedules, emptyGroup.schedules[0]] })}>+ موعد آخر</button>
      </fieldset>
      {scheduleError(g.schedules) && <p role="alert" className="note-error">{scheduleError(g.schedules)}</p>}
    </div>
  )
}

export function StudentPicker({ yearId, excludeGroupId, onPick, onClose }) {
  const [text, setText] = useState('')
  const [query, setQuery] = useState({ search: '', pageNumber: 1 })
  const [picked, setPicked] = useState({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setQuery({ search: text, pageNumber: 1 }), 350)
    return () => clearTimeout(t)
  }, [text])
  const searching = !!query.search.trim() && !!text.trim() // nothing is listed until the user searches
  const students = useGet('students', { ...query, pageSize: 10, academicYearId: yearId, excludeGroupId }, searching)
  const found = searching ? students.data : undefined
  const list = Object.values(picked)
  const add = async () => {
    setBusy(true)
    try { await onPick(list); onClose() } catch (e) { setError(e.message); setBusy(false); students.refetch() }
  }

  return (
    <Dialog title="إضافة طلاب" onClose={onClose}>
      <div className="space-y-3 text-sm">
        <input autoFocus autoComplete="off" className="input" aria-label="بحث" placeholder="ابحث بالاسم أو الكود أو الرقم القومي أو التليفون" maxLength={100} value={text} onChange={(e) => setText(e.target.value)} />
        {!searching && <p className="text-muted">اكتب للبحث عن طالب.</p>}
        {searching && students.isFetching && !found && <p role="status" className="text-muted">جارٍ البحث...</p>}
        {found?.items.map((s) => (
          <label key={s.id} className="choice">
            <input type="checkbox" checked={!!picked[s.id]} onChange={() => setPicked(({ [s.id]: had, ...rest }) => (had ? rest : { ...rest, [s.id]: s }))} />
            <span><b className="block">{s.fullName}</b><span className="text-muted">الكود: {s.code}{s.phone && ` · التليفون: ${s.phone}`}</span></span>
          </label>
        ))}
        {found && !found.items.length && <p className="text-muted">لا توجد نتائج</p>}
        {(error || students.error) && <p role="alert" className="note-error">{error || students.error.message}</p>}
        <Pager page={query.pageNumber} pages={found?.totalPages} onPage={(pageNumber) => setQuery((q) => ({ ...q, pageNumber }))} />
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" disabled={!list.length || busy} onClick={add}>إضافة المحددين ({list.length})</button>
          <button className="btn" onClick={onClose}>إغلاق</button>
        </div>
      </div>
    </Dialog>
  )
}

export const QrCards = ({ students, onClose }) => (
  <div role="dialog" aria-label="كروت QR" onKeyDown={(e) => e.key === 'Escape' && onClose()} className="print-area light m-0! fixed inset-0 z-20 overflow-auto bg-white text-ink p-6">
    <div className="mb-4 flex gap-2 print:hidden">
      <button autoFocus className="btn-primary" onClick={() => window.print()}>طباعة</button>
      <button className="btn" onClick={onClose}>إغلاق</button>
    </div>
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
      {students.map((s) => (
        <figure key={s.code} className="flex break-inside-avoid flex-col items-center gap-2 rounded-lg border border-line p-4 text-center">
          <QRCodeSVG value={s.code} size={120} />
          <figcaption><b className="block">{s.fullName}</b>الكود: {s.code}</figcaption>
        </figure>
      ))}
    </div>
  </div>
)
