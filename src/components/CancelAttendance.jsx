import { useState } from 'react'
import { api } from '../lib/api'
import { Dialog, Fields } from './ui'

// 200 and 404 close the dialog; anything else keeps it open so it can be retried
export default function CancelAttendance({ attendanceId, items, onDone, onClose }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const confirm = async () => {
    setBusy(true)
    setError('')
    try {
      onDone((await api.remove('attendance', attendanceId)).message, false)
    } catch (e) {
      if (e.status === 404) return onDone(e.message, true)
      setError(e.message)
      setBusy(false)
    }
  }
  return (
    <Dialog title="إلغاء تسجيل الحضور" onClose={onClose}>
      <div className="space-y-4 text-sm">
        <Fields items={items} />
        <p>سيتم حذف سجل الحضور نهائياً ولا يمكن التراجع.</p>
        {error && <p role="alert" className="note-error">{error}</p>}
        <div className="flex gap-2">
          <button className="btn-primary border-danger bg-danger-solid" disabled={busy} onClick={confirm}>{busy ? 'جارٍ الإلغاء...' : 'تأكيد الإلغاء'}</button>
          <button className="btn" onClick={onClose}>رجوع</button>
        </div>
      </div>
    </Dialog>
  )
}
