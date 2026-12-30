import { useState } from 'react'
import Pager, { usePaged } from '../components/Pager'
import { Link } from 'react-router-dom'
import { Icon, Skeleton } from '../components/ui'
import { DAYS, WEEK, formatSlot, sessionsByDay } from '../lib/groups'
import { Select, useAll, useAllQuery, useGet } from './groups/shared'

function Sessions({ sessions }) {
  const { shown, page, pages, setPage } = usePaged(sessions)
  if (!sessions.length) return <p className="px-2 text-muted">لا توجد مواعيد</p>
  return (
    <div className="space-y-2">
    <ul className="divide-y divide-line">
      {shown.map(({ group, slot }) => (
        <li key={`${group.id}-${slot.id}`}>
          <Link to={`/groups/${group.id}`} className="block rounded-lg px-2 py-2 hover:bg-ground">
            {/* the day is already the card's title */}
            <span className="text-xs text-muted">{formatSlot(slot).replace(`${DAYS[slot.dayOfWeek]} `, '')}</span>
            <b className="block">{group.name}</b>
            <span className="text-muted">{[group.subjectName, group.academicYearName, group.teacherName].filter(Boolean).join('، ')}</span>
          </Link>
        </li>
      ))}
    </ul>
      <Pager page={page} pages={pages} onPage={setPage} />
    </div>
  )
}

const Card = ({ title, highlight, children }) => (
  <section className={`rounded-xl border bg-surface p-3 text-sm ${highlight ? 'border-accent shadow-md' : 'border-line'}`}>
    <h2 className="mb-2 px-2 text-base font-bold">{title}</h2>
    {children}
  </section>
)

const Failed = ({ children }) => <p role="alert" className="note-error">{children}</p>

export function Timetable() {
  const { data: groups, error, refetch } = useAllQuery('groups')
  const today = new Date().getDay()
  const [day, setDay] = useState(today)

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">الجدول الأسبوعي</h1>
      <div className="max-w-xs">
        <Select label="اليوم" value={day} options={WEEK.map((d) => [d, d === today ? `${DAYS[d]} (اليوم)` : DAYS[d]])}
          onChange={(e) => setDay(Number(e.target.value))} />
      </div>
      {!groups && (error ? <Failed>{error.message} <button className="btn" onClick={() => refetch()}>إعادة المحاولة</button></Failed> : <Skeleton />)}
      {groups && (
        <Card title={`${DAYS[day]} · عدد المواعيد: ${sessionsByDay(groups).find((d) => d.day === day).sessions.length}`}>
          {/* the key resets the page when the day changes */}
          <Sessions key={day} sessions={sessionsByDay(groups).find((d) => d.day === day).sessions} />
        </Card>
      )}
    </div>
  )
}

export function Home() {
  const groups = useAll('groups')
  const students = useGet('students', { pageSize: 1 })
  const teachers = useGet('teachers', { pageSize: 1 })
  const today = new Date().getDay()
  const sessions = groups && sessionsByDay(groups).find((d) => d.day === today).sessions
  const stats = [
    ['students', 'الطلاب', students.data?.totalCount],
    ['groups', 'المجموعات', groups?.length],
    ['teachers', 'المدرسين', teachers.data?.totalCount],
    ['timetable', 'مواعيد اليوم', sessions?.length],
  ]

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">الرئيسية</h1>
      {(students.error || teachers.error) && <Failed>{(students.error || teachers.error).message}</Failed>}
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([to, label, value]) => (
          <li key={to}>
            <Link to={`/${to}`} className="block rounded-xl border border-line bg-surface p-4 transition-shadow hover:shadow-md">
              <span className="flex items-center gap-2 text-sm text-muted"><Icon name={to} />{label}</span>
              <b className="mt-2 block text-3xl tabular-nums">{value ?? '…'}</b>
            </Link>
          </li>
        ))}
      </ul>
      <Card title={`مواعيد اليوم (${DAYS[today]})`}>{sessions ? <Sessions sessions={sessions} /> : <p className="px-2 text-muted">…</p>}</Card>
    </div>
  )
}
