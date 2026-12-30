import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'

// shortcut: one request per row, because the list endpoints return only counts.
// Drop this query once they include the linked names.
export default function LinkedNames({ path, id, listKey, nameKey, empty }) {
  const { data, isError } = useQuery({
    queryKey: ['linked', path, id],
    queryFn: ({ signal }) => api.get(`${path}/${id}/${listKey === 'subjects' ? 'subjects' : 'academic-years'}`, { onlyAssigned: true }, signal),
    select: (res) => res[listKey],
  })

  if (isError && !data) return <span className="rounded bg-red-50 px-2 py-0.5 text-danger">تعذر التحميل</span>
  if (!data) return <span className="text-muted">جارٍ التحميل...</span>
  if (!data.length) return <span className="text-muted">{empty}</span>
  return (
    <ul className="flex flex-wrap gap-1.5">
      {data.map((item) => (
        <li key={item.gradeSubjectId} className="rounded-lg bg-brand-soft px-2.5 py-1">{item[nameKey]}</li>
      ))}
    </ul>
  )
}
