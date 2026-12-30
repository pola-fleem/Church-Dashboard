import { Fragment, useEffect, useRef, useState } from 'react'

const paths = {
  years: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',
  subjects: 'M12 6c-2-2-5-2-8-1v13c3-1 6-1 8 1 2-2 5-2 8-1V5c-3-1-6-1-8 1zm0 0v13',
  teachers: 'M12 12a4 4 0 100-8 4 4 0 000 8zm-7 8c1-4 4-5 7-5s6 1 7 5',
  groups: 'M9 11a3 3 0 100-6 3 3 0 000 6zm-6 8c1-4 3-5 6-5s5 1 6 5M16 5a3 3 0 010 6m2 3c2 1 3 3 3 5',
  students: 'M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5M22 9v6',
  home: 'M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6',
  timetable: 'M12 3a9 9 0 100 18 9 9 0 000-18zm0 4v5l3 3',
  prev: 'M9 6l6 6-6 6',
  next: 'M15 6l-6 6 6 6',
  attendance: 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 12l3 3 5-6',
  pause: 'M9 5v14M15 5v14',
  settings: 'M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4',
  plus: 'M12 5v14M5 12h14',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
  restore: 'M4 12a8 8 0 108-8H8m0 0l3-3M8 4l3 3',
  close: 'M6 6l12 12M18 6L6 18',
  menu: 'M4 6h16M4 12h16M4 18h16',
}

export const Icon = ({ name, className = 'size-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"
    strokeLinejoin="round" className={className} aria-hidden="true">
    <path d={paths[name]} />
  </svg>
)

// Native <dialog>: focus trap, Esc and top layer come from the browser.
export function Dialog({ title, onClose, children }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!ref.current.open) ref.current.showModal()
  }, [])
  return (
    <dialog ref={ref} onClose={onClose} aria-label={title}
      className="m-auto max-h-[90dvh] w-[min(30rem,calc(100%-2rem))] overflow-y-auto rounded-2xl bg-surface p-6 text-ink shadow-xl">
      <h2 className="mb-4 text-lg font-bold">{title}</h2>
      {children}
    </dialog>
  )
}

// await ask(...) resolves true or false; replaces the browser's confirm()
export function useConfirm() {
  const [q, setQ] = useState(null)
  const ask = (title, text, label = 'تأكيد', danger = true) => new Promise((resolve) => setQ({ title, text, label, danger, resolve }))
  const answer = (value) => { q.resolve(value); setQ(null) }
  const dialog = q && (
    <Dialog title={q.title} onClose={() => answer(false)}>
      <p className="mb-5 text-sm">{q.text}</p>
      <div className="flex gap-2">
        <button className={`btn-primary ${q.danger ? 'border-danger bg-danger-solid' : ''}`} onClick={() => answer(true)}>{q.label}</button>
        <button className="btn" onClick={() => answer(false)}>إلغاء</button>
      </div>
    </Dialog>
  )
  return [dialog, ask]
}

export function useToast() {
  const [t, setT] = useState(null)
  useEffect(() => {
    if (!t || t.bad) return // errors stay until dismissed
    const timer = setTimeout(() => setT(null), 4000)
    return () => clearTimeout(timer)
  }, [t])
  const show = (text, bad = false) => setT({ text, bad, id: Date.now() })
  const toast = (
    <div aria-live="polite" className="fixed inset-x-4 bottom-4 z-10 mx-auto w-fit max-w-md">
      {t && (
        <p key={t.id} className={`enter flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-white shadow-lg ${t.bad === 'warn' ? 'bg-yellow-300 text-yellow-950' : t.bad ? 'bg-danger-solid' : 'bg-toast'}`}>
          {t.text}
          <button aria-label="إغلاق" className="cursor-pointer" onClick={() => setT(null)}><Icon name="close" /></button>
        </p>
      )}
    </div>
  )
  return [toast, show]
}

export const Skeleton = () => (
  <div role="status" aria-label="جارٍ التحميل" className="space-y-3">
    {[1, 2, 3].map((n) => <div key={n} className="h-20 animate-pulse rounded-xl border border-line bg-surface" />)}
  </div>
)

export const Badge = ({ tone = 'ok', children }) => (
  <span className={`rounded-full whitespace-nowrap px-2.5 py-0.5 text-xs font-medium ${{ ok: 'bg-brand-soft text-accent', off: 'bg-ground text-muted', bad: 'bg-red-50 text-danger' }[tone]}`}>{children}</span>
)

// label: value pairs; empty values are skipped
export const Fields = ({ items, className = '' }) => (
  <dl className={`grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-3 ${className}`}>
    {items.filter(([, value]) => value != null && value !== '').map(([label, value]) => (
      <div key={label}>
        <dt className="text-xs text-muted">{label}</dt>
        <dd className="font-medium break-words"><bdi>{value}</bdi></dd>
      </div>
    ))}
  </dl>
)

// <option> list with a native separator between choices (<hr> is valid inside <select>)
export const separated = (items) => items?.map((item, i) => (
  <Fragment key={item.props.value ?? item.key}>
    {i > 0 && <hr />}
    {item}
  </Fragment>
))
