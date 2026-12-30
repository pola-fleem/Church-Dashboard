import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useConfirm } from '../components/ui'
import { api } from '../lib/api'
import { logout } from '../lib/auth'
import { getTheme, setTheme } from '../lib/theme'

const PHRASE = 'RESET' // the on-screen check; the server has its own word, never stored in this code

export default function Settings() {
  const client = useQueryClient()
  const [typed, setTyped] = useState('')
  const [serverWord, setServerWord] = useState('')
  const [backedUp, setBackedUp] = useState(false)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [confirmDialog, ask] = useConfirm()
  const [theme, setChoice] = useState(getTheme)
  const ready = typed.trim().toUpperCase() === PHRASE && !!serverWord.trim() && backedUp && !busy

  const signOut = async () => {
    if (await ask('تسجيل الخروج', 'أي قوائم لم يتم حفظها ستُفقد.', 'تسجيل الخروج')) logout()
  }

  const reset = async (e) => {
    e.preventDefault()
    if (!ready || !(await ask('تأكيد أخير', 'سيتم حذف كل المجموعات وكل سجل الحضور نهائياً. لا يمكن التراجع.', 'احذف الآن'))) return
    setBusy(true)
    setError('')
    try {
      const res = await api.send('POST', 'settings/reset-term', { confirmText: serverWord.trim() })
      setResult(res)
      setTyped(''); setServerWord(''); setBackedUp(false)
      client.resetQueries()
    } catch (err) { setError(err.message) }
    setBusy(false)
  }

  return (
    <section className="max-w-xl space-y-4 text-sm">
      <h1 className="text-2xl font-bold">الإعدادات</h1>
      {result && (
        <p role="status" className="rounded-lg bg-brand-soft p-3">
          {result.message}
          {/* the guide promises four counts and the spec two, so show whichever arrive */}
          {[['deletedGroupsCount', 'المجموعات'], ['deletedSchedulesCount', 'المواعيد'], ['deletedGroupStudentsCount', 'ربط الطلاب'], ['deletedAttendancesCount', 'سجلات الحضور']]
            .filter(([key]) => result.data?.[key] != null)
            .map(([key, label]) => <span key={key} className="block">{label}: {result.data[key]}</span>)}
        </p>
      )}
      <fieldset className="rounded-xl border border-line bg-surface p-4">
        <legend className="px-1 text-base font-bold">المظهر</legend>
        <div className="flex flex-wrap gap-2">
          {[['auto', 'تلقائي (حسب الجهاز)'], ['light', 'فاتح'], ['dark', 'داكن']].map(([value, label]) => (
            <label key={value} className="choice">
              <input type="radio" name="theme" checked={theme === value} onChange={() => { setTheme(value); setChoice(value) }} />{label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-4">
        <h2 className="text-base font-bold">الحساب</h2>
        <button type="button" className="btn" onClick={signOut}>تسجيل الخروج</button>
      </div>
      <form onSubmit={reset} className="space-y-4 rounded-xl border border-danger bg-surface p-4">
        <h2 className="text-lg font-bold">إنهاء الترم</h2>
        <p><b className="text-danger">يُحذف:</b> كل المجموعات وكل سجل الحضور.</p>
        <p><b>يبقى:</b> الطلاب والمدرسين والمواد والسنوات الدراسية.</p>
        <label className="flex items-start gap-2">
          <input type="checkbox" className="mt-1" checked={backedUp} onChange={(e) => setBackedUp(e.target.checked)} />
          صدّرت ملفات Excel للمجموعات التي أريد الاحتفاظ بطلابها
        </label>
        <label className="flex flex-col gap-2">
          <span>اكتب: {PHRASE}</span>
          <input className="input" value={typed} onChange={(e) => setTyped(e.target.value)} />
        </label>
        <label className="flex flex-col gap-2">
          <span>كلمة تأكيد السيرفر (من مسؤول الـ Backend)</span>
          <input type="password" className="input" autoComplete="new-password" value={serverWord} onChange={(e) => setServerWord(e.target.value)} />
        </label>
        {error && <p role="alert" className="note-error">{error}</p>}
        <button className="btn-primary border-danger bg-danger-solid" disabled={!ready}>{busy ? 'جارٍ الحذف...' : 'حذف بيانات الترم'}</button>
      </form>
      {confirmDialog}
    </section>
  )
}
