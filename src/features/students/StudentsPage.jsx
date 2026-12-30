import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import Pager from '../../components/Pager'
import { Badge, Fields, Icon, Skeleton, useToast } from '../../components/ui'
import { useList } from '../../hooks/useList'
import { api } from '../../lib/api'
import { QrCards, Select, useAll } from '../groups/shared'
import StudentForm from './StudentForm'

function Groups({ id }) {
  const { data, isError } = useQuery({ queryKey: ['student-groups', id], queryFn: ({ signal }) => api.get(`students/${id}/groups`, undefined, signal) })
  if (!data) return <span className="text-muted">{isError ? 'تعذر التحميل' : 'جارٍ التحميل...'}</span>
  return data.groups.length ? data.groups.map((g) => `${g.name} (${g.subjectName})`).join('، ') : 'بدون مجموعة'
}

export default function StudentsPage() {
  const { data, error, loading, query, update, reload } = useList('students')
  const years = useAll('academic-years')
  const [adding, setAdding] = useState(false)
  const [cards, setCards] = useState(null)
  const [loadingCards, setLoadingCards] = useState(false)
  const showAllCards = async () => {
    setLoadingCards(true)
    try {
      const all = await api.getAll('students', query) // every page, with the current search and filters
      if (all.length) setCards(all)
      else show('لا يوجد طلاب لعرض كروتهم', 'warn')
    } catch (e) { show(e.message, true) }
    setLoadingCards(false)
  }
  const [toast, show] = useToast()

  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">الطلاب</h1>
          {data && <p className="text-sm text-muted">الإجمالي: {data.totalCount}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" onClick={() => setAdding(true)}><Icon name="plus" />إضافة طالب</button>
          <Link className="btn" to="/students/bulk">إضافة دفعة طلاب</Link>
          <button className="btn" disabled={loadingCards} onClick={showAllCards}>{loadingCards ? 'جارٍ التحميل...' : 'عرض كل كروت QR'}</button>
        </div>
      </header>
      <div className="grid items-end gap-3 sm:grid-cols-3">
        <input className="input" type="search" aria-label="بحث" placeholder="الاسم أو الكود أو الرقم القومي أو التليفون" maxLength={100}
          value={query.search} onChange={(e) => update({ search: e.target.value })} />
        <Select label="السنة الدراسية" all value={query.academicYearId ?? ''} options={years?.map((y) => [y.id, y.name])}
          onChange={(e) => update({ academicYearId: e.target.value })} />
        <label className="flex items-center gap-2 py-2 text-sm">
          <input type="checkbox" checked={query.includeInactive} onChange={(e) => update({ includeInactive: e.target.checked })} />عرض الموقوفين
        </label>
      </div>
      {error && <p role="alert" className="note-error">{error} <button className="btn" onClick={reload}>إعادة المحاولة</button></p>}
      {loading && !data && <Skeleton />}
      {data && !data.items.length && <p className="rounded-xl border border-line bg-surface p-8 text-center text-muted">لا يوجد طلاب مطابقون.</p>}
      <ul className="space-y-3">
        {data?.items.map((s) => (
          <li key={s.id} className="relative space-y-3 rounded-xl border border-line bg-surface p-4 transition-shadow hover:shadow-md">
            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <Link to={`/students/${s.id}`} className="text-lg font-bold text-accent after:absolute after:inset-0">{s.fullName}</Link>
                {!s.isActive && <Badge tone="off">موقوف</Badge>}
              </div>
              <button className="btn relative z-[1]" onClick={() => setCards([s])}>QR</button>
            </div>
            <Fields items={[['الكود', s.code], ['السنة الدراسية', s.currentAcademicYearName], ['الرقم القومي', s.nationalId],
              ['التليفون', s.phone], ['تليفون ولي الأمر', s.parentPhone], ['المجموعات', <Groups key="g" id={s.id} />]]} />
          </li>
        ))}
      </ul>
      <Pager page={query.pageNumber} pages={data?.totalPages} total={data?.totalCount} size={query.pageSize}
        onPage={(pageNumber) => update({ pageNumber })} onSize={(pageSize) => update({ pageSize })} />
      {adding && <StudentForm onClose={() => setAdding(false)}
        onSaved={(message, student, again) => {
          setAdding(again); show(`${message} - الكود ${student.code}`); if (!again) setCards([student]); reload() }} />}
      {cards && <QrCards students={cards} onClose={() => setCards(null)} />}
      {toast}
    </section>
  )
}
