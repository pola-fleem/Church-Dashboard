import { Fragment, useEffect, useRef } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { pages } from '../features/pages'
import { Icon } from './ui'
import Logo from './Logo'

const Brand = () => (
  <div className="flex items-center gap-2">
    {/* the white ring keeps the green icon visible on the green bar */}
    <Logo className="size-12" />
    <span className="text-base font-bold">إدارة الخدمة</span>
  </div>
)

const Links = ({ onPick }) => (
  <div className="flex flex-col gap-1">
    {[{ to: '', icon: 'home', nav: 'الرئيسية' }, { to: 'timetable', nav: 'الجدول' }, ...pages, { to: 'groups', nav: 'المجموعات' }, { to: 'students', nav: 'الطلاب' }, { to: 'attendance', nav: 'الحضور' }, { to: 'settings', nav: 'الإعدادات' }].map((p, i) => (
      <Fragment key={p.to}>
        {i > 0 && <span aria-hidden="true" className="h-px w-full bg-white/25" />}
        <NavLink to={`/${p.to}`} end={!p.to} onClick={onPick}
          className={({ isActive }) => `flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm ${isActive ? 'bg-side-active font-bold text-side-active-ink' : 'hover:bg-white/10'}`}>
          <Icon name={p.icon ?? p.to} />{p.nav}
        </NavLink>
      </Fragment>
    ))}
  </div>
)

// wide screens: a fixed sidebar. Phones and tablets: a top bar with a button that opens the same links.
export default function Menu() {
  const drawer = useRef(null)
  const { pathname } = useLocation()
  const close = () => drawer.current.close()

  useEffect(close, [pathname]) // also covers the browser's back button
  useEffect(() => {
    const wide = window.matchMedia('(min-width: 64rem)')
    const onChange = () => wide.matches && close()
    wide.addEventListener('change', onChange)
    return () => wide.removeEventListener('change', onChange)
  }, [])

  return (
    <>
      <header className="sticky top-0 z-10 flex items-center justify-between bg-side px-3 py-2 text-white lg:hidden print:hidden">
        <Brand />
        <button type="button" aria-label="القائمة" aria-haspopup="dialog" onClick={() => drawer.current.showModal()}
          className="flex size-11 cursor-pointer items-center justify-center rounded-lg border border-white/30">
          <Icon name="menu" className="size-6" />
        </button>
      </header>
      {/* a click on the dimmed area lands on the dialog itself */}
      <dialog ref={drawer} aria-label="القائمة" onClick={(e) => e.target === e.currentTarget && close()}
        className="drawer my-0 mr-0 ml-auto h-dvh max-h-none w-64 max-w-[85%] overflow-y-auto bg-side text-white">
        <div className="min-h-full p-3">
          <div className="mb-2 flex items-center justify-between gap-2 border-b border-white/25 pb-3">
            <Brand />
            <button type="button" aria-label="إغلاق" onClick={close} className="flex size-11 cursor-pointer items-center justify-center rounded-lg">
              <Icon name="close" className="size-6" />
            </button>
          </div>
          <Links onPick={close} />
        </div>
      </dialog>
      <nav className="sticky top-0 hidden h-dvh w-56 shrink-0 self-start overflow-y-auto bg-side p-3 text-sm text-white lg:block">
        <div className="mb-2 border-b border-white/25 px-2 pb-3 pt-1"><Brand /></div>
        <Links />
      </nav>
    </>
  )
}
