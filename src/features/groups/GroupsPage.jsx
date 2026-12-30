import ExportButton from '../../components/ExportButton'
import Pager from '../../components/Pager'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useList } from '../../hooks/useList'
import { api } from '../../lib/api'
import { DAYS, formatSlot, isTimeClash } from '../../lib/groups'
import { Select, useAll, useGet } from './shared'
import { Badge, Fields, Icon, Skeleton, useConfirm, useToast } from '../../components/ui'

const unique = (list, key, name) => [...new Map(list.map((x) => [x[key], x[name]]))]

export default function GroupsPage() {
  const { data, error, loading, query, update, reload } = useList('groups', { includeInactive: true })
  const { teacherId = '', academicYearId = '', subjectId = '', dayOfWeek = '' } = query
  const navigate = useNavigate()
  const [confirmDialog, ask] = useConfirm()
  const [toast, show] = useToast()
  const teachers = useAll('teachers')
  const years = useAll('academic-years')
  const subjects = useAll('subjects')
  const pairs = useGet(`teachers/${teacherId}/grade-subjects`, undefined, !!teacherId).data?.gradeSubjects
  const yearSubjects = useGet(`academic-years/${academicYearId}/subjects`, { onlyAssigned: true }, !teacherId && !!academicYearId).data?.subjects
  const subjectYears = useGet(`subjects/${subjectId}/academic-years`, { onlyAssigned: true }, !teacherId && !!subjectId).data?.academicYears

  // linked filters: only related combinations are accepted by the API
  const yearOptions = teacherId ? pairs && unique(pairs.filter((p) => !subjectId || p.subjectId == subjectId), 'academicYearId', 'academicYearName')
    : subjectId ? subjectYears && unique(subjectYears, 'academicYearId', 'academicYearName') : years?.map((y) => [y.id, y.name])
  const subjectOptions = teacherId ? pairs && unique(pairs.filter((p) => !academicYearId || p.academicYearId == academicYearId), 'subjectId', 'subjectName')
    : academicYearId ? yearSubjects && unique(yearSubjects, 'subjectId', 'subjectName') : subjects?.map((s) => [s.id, s.name])

  useEffect(() => {
    const stale = (v, options) => v && options && !options.some(([id]) => id == v)
    if (stale(academicYearId, yearOptions)) update({ academicYearId: '' })
    else if (stale(subjectId, subjectOptions)) update({ subjectId: '' })
  })

  const [busy, setBusy] = useState(null)
  const attempt = async (action) => {
    try { show((await action()).message); reload() } catch (e) { show(e.message, true); return e }
  }
  const remove = async (g) => {
    if (!(await ask('حذف المجموعة', `سيتم حذف "${g.name}" نهائياً.`, 'حذف'))) return
    setBusy(g.id)
    const e = await attempt(() => api.remove('groups', g.id))
    if (e?.status === 409 && (await ask('تعذر الحذف', e.message, 'تعطيل المجموعة')))
      await attempt(() => api.save('groups', g.id, { isActive: false }))
    setBusy(null)
  }

  return (
    <section className="space-y-4">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">المجموعات</h1>
        <Link className="btn-primary" to="/groups/new"><Icon name="plus" />إنشاء مجموعة</Link>
      </header>
      <div className="grid items-end gap-2 sm:grid-cols-3">
        <input className="input" aria-label="بحث" placeholder="ابحث باسم المجموعة" maxLength={100} value={query.search} onChange={(e) => update({ search: e.target.value })} />
        <Select label="المدرس" all value={teacherId} options={teachers?.map((t) => [t.id, t.fullName])} onChange={(e) => update({ teacherId: e.target.value })} />
        <Select label="السنة الدراسية" all value={academicYearId} options={yearOptions} onChange={(e) => update({ academicYearId: e.target.value })} />
        <Select label="المادة" all value={subjectId} options={subjectOptions} onChange={(e) => update({ subjectId: e.target.value })} />
        <Select label="اليوم" all value={dayOfWeek} options={DAYS.map((d, i) => [i, d])} onChange={(e) => update({ dayOfWeek: e.target.value })} />
        <div className="flex items-center justify-between gap-2 text-sm">
          <label><input type="checkbox" checked={query.includeInactive} onChange={(e) => update({ includeInactive: e.target.checked })} /> عرض غير المفعلة</label>
          <button className="btn" onClick={() => update({ search: '', teacherId: '', academicYearId: '', subjectId: '', dayOfWeek: '', includeInactive: true })}>مسح الفلاتر</button>
        </div>
      </div>
      {error && <p role="alert" className="note-error">{error} <button className="btn" onClick={reload}>إعادة المحاولة</button></p>}
      {loading && !data && <Skeleton />}
      {data && !data.items.length && <p className="rounded-xl border border-line bg-surface p-8 text-center text-muted">لا توجد مجموعات مطابقة. غيّر الفلاتر أو أنشئ مجموعة.</p>}
      <ul className="space-y-2">
        {data?.items.map((g) => (
          <li key={g.id} className={`${g.isActive ? 'bg-surface' : 'border-dashed bg-ground'} relative space-y-3 rounded-xl border border-line p-4 transition-shadow hover:shadow-md focus-within:shadow-md`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                {/* the after: layer stretches this link over the whole card */}
                <Link to={`/groups/${g.id}`} className="text-lg font-bold text-accent after:absolute after:inset-0">{g.name}</Link>
                <Badge tone={g.isActive ? 'ok' : 'off'}>{g.isActive ? 'نشطة' : 'غير مفعلة'}</Badge>
              </div>
              <div className="ms-auto flex flex-wrap justify-end gap-2">
              <ExportButton groupId={g.id} className="relative z-[1]" onError={(m) => show(m, true)} />
              {!g.isActive && (
                <button className="btn relative z-[1]" disabled={busy === g.id}
                  onClick={async () => {
                    setBusy(g.id)
                    const e = await attempt(() => api.save('groups', g.id, { isActive: true }))
                    setBusy(null)
                    if (e && isTimeClash(e) && (await ask('تعارض في المواعيد', e.message, 'تعديل الموعد', false))) navigate(`/groups/${g.id}`, { state: { edit: true } })
                  }}>
                  إعادة تفعيل
                </button>
              )}
              <button className="btn relative z-[1] text-danger" aria-label="حذف" title="حذف" disabled={busy === g.id} onClick={() => remove(g)}><Icon name="trash" /></button>
              </div>
            </div>
            <Fields items={[['السنة الدراسية', g.academicYearName], ['المادة', g.subjectName], ['المدرس', g.teacherName], ['الترم', g.termName],
              ['المواعيد', g.schedules.map(formatSlot).join('، ')], ['عدد الطلاب', g.studentsCount]]} />
          </li>
        ))}
      </ul>
      <Pager page={query.pageNumber} pages={data?.totalPages} total={data?.totalCount} size={query.pageSize}
        onPage={(pageNumber) => update({ pageNumber })} onSize={(pageSize) => update({ pageSize })} />
      {confirmDialog}{toast}
    </section>
  )
}
