import { useState } from 'react'
import { Dialog } from './ui'

export default function FormModal({ title, ready, error, onSubmit, onSaved, onClose, children, extra, onPrimary }) {
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setFailure('')
    try {
      const res = await onSubmit()
      await onSaved(res.message, res.data)
      setSaving(false) // the form may stay open for the next entry
    } catch (err) {
      setFailure(err.message)
      setSaving(false)
    }
  }

  return (
    <Dialog title={title} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {ready ? children : !error && <p role="status" className="text-muted">جارٍ التحميل...</p>}
        {(error || failure) && <p role="alert" className="note-error">{error || failure}</p>}
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" disabled={!ready || saving} onClick={onPrimary}>{saving ? 'جارٍ الحفظ...' : 'حفظ'}</button>
          {extra}
          <button type="button" className="btn" onClick={onClose}>إلغاء</button>
        </div>
      </form>
    </Dialog>
  )
}
