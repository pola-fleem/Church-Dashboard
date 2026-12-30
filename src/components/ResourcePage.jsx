import { useEffect, useState } from 'react'
import Pager from './Pager'
import { useList } from '../hooks/useList'
import { api } from '../lib/api'
import { Dialog, Icon } from './ui'

export default function ResourcePage({ title, path, columns, Form, searchHint = 'ابحث بالاسم' }) {
  const { data, error, loading, query, update, reload } = useList(path)
  const [editing, setEditing] = useState(undefined) // undefined: closed, null: new
  const [ask, setAsk] = useState(null)
  const [toast, setToast] = useState(null)
  const [busy, setBusy] = useState([]) // row ids with a request in flight

  useEffect(() => {
    if (!toast || toast.bad) return // errors stay until the next action
    const timer = setTimeout(() => setToast(null), 4000)
    return () => clearTimeout(timer)
  }, [toast])

  const run = async (id, action) => {
    setAsk(null)
    setBusy((b) => [...b, id])
    try {
      const res = await action()
      setToast({ text: res.message })
      reload()
    } catch (e) {
      setToast({ text: e.message, bad: true })
      return e
    } finally {
      setBusy((b) => b.filter((x) => x !== id))
    }
  }
  const setActive = (row, isActive) => run(row.id, () => api.save(path, row.id, { isActive }))
  const remove = async (row) => {
    const e = await run(row.id, () => api.remove(path, row.id))
    if (e?.status === 409)
      setAsk({ title: 'تعذر الحذف', text: e.message, label: 'إلغاء التفعيل', action: () => setActive(row, false) })
  }
  const confirmRemove = (row) =>
    setAsk({ title: 'حذف نهائي', text: `سيتم حذف "${row[columns[0][1]]}" ولا يمكن التراجع.`, label: 'حذف', action: () => { setAsk(null); remove(row) } })

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{title}</h1>
          {data && <p className="text-sm text-muted tabular-nums">الإجمالي: {data.totalCount}</p>}
        </div>
        <button className="btn-primary" onClick={() => setEditing(null)}><Icon name="plus" />إضافة</button>
      </header>
      <div className="flex flex-wrap items-center gap-3">
        <input type="search" className="input max-w-xs" aria-label={searchHint} placeholder={searchHint}
          value={query.search} onChange={(e) => update({ search: e.target.value })} />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={query.includeInactive}
            onChange={(e) => update({ includeInactive: e.target.checked })} />عرض غير المفعل
        </label>
      </div>
      {error && <p role="alert" className="note-error">{error} <button className="btn" onClick={reload}>إعادة المحاولة</button></p>}
      <div className="overflow-x-auto rounded-xl border border-line bg-surface" aria-busy={loading}>
        <table className="block w-full text-sm tabular-nums sm:table">
          <thead className="hidden bg-brand-soft/60 text-muted sm:table-header-group">
            <tr>
              {columns.map(([label]) => <th key={label} className="p-3 text-start font-medium">{label}</th>)}
              <th><span className="sr-only">إجراءات</span></th>
            </tr>
          </thead>
          <tbody className="block divide-y divide-line sm:table-row-group">
            {loading && !data && [1, 2, 3, 4].map((n) => (
              <tr key={n} className="block sm:table-row"><td colSpan={columns.length + 1} className="block p-3 sm:table-cell"><div className="h-6 animate-pulse rounded bg-ground" /></td></tr>
            ))}
            {data?.items.map((row) => (
              <tr key={row.id} className="block py-2 hover:bg-ground sm:table-row sm:py-0">
                {columns.map(([label, key, render], i) => (
                  <td key={label} className={`flex items-start gap-3 px-3 py-1.5 sm:table-cell sm:py-3 ${i ? '' : 'font-medium'}`}>
                    <span className="w-20 shrink-0 text-muted sm:hidden">{label}</span>
                    {render ? render(row) : (row[key] ?? '-')}
                    {!i && !row.isActive && <span className="ms-2 whitespace-nowrap rounded-full bg-ground px-2 py-0.5 text-xs text-muted">غير مفعل</span>}
                  </td>
                ))}
                <td className="block p-2 sm:table-cell">
                  <div className="flex justify-end gap-1">
                    <button className="btn" aria-label="تعديل" disabled={busy.includes(row.id)} title="تعديل" onClick={() => setEditing(row.id)}><Icon name="edit" /></button>
                    {!row.isActive && <button className="btn" aria-label="تفعيل" disabled={busy.includes(row.id)} title="تفعيل" onClick={() => setActive(row, true)}><Icon name="restore" /></button>}
                    {row.isActive && <button className="btn" aria-label="إيقاف" title="إيقاف" disabled={busy.includes(row.id)}
                      onClick={() => setAsk({ title: 'إيقاف', text: `سيتم إيقاف "${row[columns[0][1]]}" ويمكن تفعيله لاحقاً.`, label: 'إيقاف', action: () => setActive(row, false) })}><Icon name="pause" /></button>}
                    <button className="btn text-danger" aria-label="حذف" disabled={busy.includes(row.id)} title="حذف" onClick={() => confirmRemove(row)}><Icon name="trash" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data && !data.items.length && (
          <p className="p-8 text-center text-muted">{query.search ? 'لا توجد نتائج مطابقة. جرّب بحثاً آخر.' : 'لا توجد بيانات بعد. ابدأ بزر "إضافة".'}</p>
        )}
      </div>
      <Pager page={query.pageNumber} pages={data?.totalPages} total={data?.totalCount} size={query.pageSize}
        onPage={(pageNumber) => update({ pageNumber })} onSize={(pageSize) => update({ pageSize })} />
      {editing !== undefined && (
        <Form id={editing} onClose={() => setEditing(undefined)}
          onSaved={(text) => { setEditing(undefined); setToast({ text }); reload() }} />
      )}
      {ask && (
        <Dialog title={ask.title} onClose={() => setAsk(null)}>
          <p className="mb-5 text-sm">{ask.text}</p>
          <div className="flex gap-2">
            <button className="btn-primary border-danger bg-danger-solid" onClick={ask.action}>{ask.label}</button>
            <button className="btn" onClick={() => setAsk(null)}>إلغاء</button>
          </div>
        </Dialog>
      )}
      <div aria-live="polite" className="fixed inset-x-4 bottom-4 mx-auto w-fit max-w-md">
        {toast && (
          <p className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-white shadow-lg ${toast.bad ? 'bg-danger-solid' : 'bg-toast'}`}>
            {toast.text}
            <button aria-label="إغلاق" className="cursor-pointer" onClick={() => setToast(null)}><Icon name="close" /></button>
          </p>
        )}
      </div>
    </section>
  )
}
