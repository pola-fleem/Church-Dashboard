import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { api } from '../lib/api'
import { getToken, saveSession } from '../lib/auth'
import Logo from '../components/Logo'

export default function Login() {
  const [userName, setUserName] = useState('')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (getToken()) return <Navigate to="/" replace />

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const { data } = await api.send('POST', 'auth/login', { userName: userName.trim(), password })
      saveSession(data) // the next render redirects home
    } catch (err) {
      setError(err.message)
    }
    setBusy(false)
  }

  // on phones and tablets, focusing on load would open the keyboard over the page
  const wide = window.matchMedia('(min-width: 64rem)').matches
  const field = 'input min-h-12 text-base' // under 16px, iPhones zoom in on focus

  // the green behind the form's rounded left edge is the page background. phone: green header and a white sheet. tablet: a centered card. sideways: two columns. wide: as a split page.
  return (
    <main data-page="login" className="flex min-h-dvh flex-col bg-side md:items-center md:justify-center md:p-8 short:flex-row short:items-stretch short:p-0 lg:grid lg:grid-cols-3 lg:items-stretch lg:p-0">
      {/* right-to-left page: on wide screens the form comes first and takes two thirds */}
      <div className="order-2 grid flex-1 content-start justify-items-center rounded-t-3xl bg-surface px-6 py-6 md:w-full md:max-w-md md:flex-none md:rounded-3xl md:p-8 md:shadow-xl short:max-w-none short:flex-1 short:content-center short:rounded-none short:rounded-s-3xl short:px-8 short:py-3 short:shadow-none lg:order-none lg:col-span-2 lg:max-w-none lg:content-center lg:rounded-none lg:rounded-l-[3rem] lg:shadow-none">
        <form onSubmit={submit} className="enter w-full max-w-md space-y-4 short:space-y-2 lg:space-y-5">
          <h1 className="text-2xl font-bold short:text-xl">تسجيل الدخول</h1>
          <label className="flex flex-col gap-2 text-sm font-medium short:gap-1">
            <span>اسم المستخدم</span>
            <input className={field} dir="ltr" required autoFocus={wide} autoComplete="username" autoCapitalize="none"
              value={userName} onChange={(e) => setUserName(e.target.value)} />
          </label>
          <div className="flex flex-col gap-2 text-sm font-medium short:gap-1">
            <label htmlFor="password">كلمة المرور</label>
            <div className="relative" dir="ltr">
              <input id="password" className={`${field} pr-20`} required autoComplete="current-password"
                type={visible ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" className="absolute inset-y-1 right-1 cursor-pointer rounded-md px-3 text-accent hover:bg-brand-soft"
                aria-pressed={visible} onClick={() => setVisible(!visible)}>
                {visible ? 'إخفاء' : 'إظهار'}
              </button>
            </div>
          </div>
          {error && <p role="alert" className="note-error">{error}</p>}
          <button className="btn-primary min-h-12 w-full text-base" disabled={busy}>{busy ? 'جارٍ الدخول...' : 'تسجيل الدخول'}</button>
        </form>
      </div>
      <div className="enter order-1 flex flex-col items-center justify-center gap-3 px-6 py-5 text-white md:pb-8 md:pt-0 short:w-2/5 short:p-4 lg:order-none lg:gap-6 lg:bg-side lg:py-8">
        <Logo alt="كنيسة السيدة العذراء وأبي سيفين" className="w-[clamp(7rem,22dvh,11rem)] shadow-lg md:w-52 short:w-[min(12rem,55dvh)] lg:w-full lg:max-w-sm" />
        <p className="text-2xl font-bold lg:text-4xl">إدارة الخدمة</p>
      </div>
    </main>
  )
}
