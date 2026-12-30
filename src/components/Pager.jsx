import { useState } from 'react'
import { Icon, separated } from './ui'

export default function Pager({ page, pages, onPage, size, total, onSize }) {
  const sizable = onSize && total > 10
  if (!(pages > 1) && !sizable) return null
  // after a page change, show the new page from its top instead of leaving the reader at the bottom
  const go = (next, nav) => {
    onPage(next)
    nav.parentElement.scrollIntoView({ block: 'start' })
  }
  return (
    <nav aria-label="الصفحات" className="flex flex-wrap items-center gap-3 text-sm tabular-nums">
      <button type="button" className="btn min-h-11" disabled={page <= 1} onClick={(e) => go(page - 1, e.currentTarget.parentElement)}>
        <Icon name="prev" />السابق
      </button>
      <span aria-live="polite">صفحة {page} من {Math.max(pages, 1)}</span>
      <button type="button" className="btn min-h-11" disabled={page >= pages} onClick={(e) => go(page + 1, e.currentTarget.parentElement)}>
        التالي<Icon name="next" />
      </button>
      {sizable && (
        <select className="input ms-auto w-auto" aria-label="عدد العناصر في الصفحة" value={size} onChange={(e) => onSize(Number(e.target.value))}>
          {separated([10, 25, 50, 100].map((n) => <option key={n} value={n}>{n}</option>))}
        </select>
      )}
    </nav>
  )
}

// for lists the API returns in one piece
export function usePaged(items = [], size = 10) {
  const [wanted, setPage] = useState(1)
  const pages = Math.max(1, Math.ceil(items.length / size))
  const page = Math.min(wanted, pages) // stays valid after deletions
  return { shown: items.slice((page - 1) * size, page * size), page, pages, setPage }
}
