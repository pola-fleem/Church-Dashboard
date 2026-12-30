import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'

const groupBySubject = ({ gradeSubjects }) => {
  const bySubject = new Map()
  for (const g of gradeSubjects) {
    const entry = bySubject.get(g.subjectId) ?? { name: g.subjectName, years: [] }
    entry.years.push(g.academicYearName)
    bySubject.set(g.subjectId, entry)
  }
  return [...bySubject]
}

// shortcut: one request per row, because GET /teachers returns only a count.
// Drop this query once the list endpoint includes gradeSubjects.
export default function TeacherSubjects({ teacher }) {
  const { data: subjects, isError } = useQuery({
    queryKey: ['teacher-subjects', teacher.id],
    queryFn: ({ signal }) => api.get(`teachers/${teacher.id}/grade-subjects`, undefined, signal),
    select: groupBySubject,
  })

  if (isError && !subjects) return <span className="rounded bg-red-50 px-2 py-0.5 text-danger">تعذر تحميل المواد</span>
  if (!subjects) return <span className="text-muted">جارٍ التحميل...</span>
  if (!subjects.length) return <span className="text-muted">لا توجد مواد</span>
  return (
    <ul className="flex flex-wrap gap-1.5">
      {subjects.map(([id, { name, years }]) => (
        <li key={id} className="rounded-lg bg-brand-soft px-2.5 py-1">
          <b className="font-medium">{name}</b>
          <span className="text-muted">: {years.join('، ')}</span>
        </li>
      ))}
    </ul>
  )
}
