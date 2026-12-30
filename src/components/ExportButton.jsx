import { useState } from 'react'
import { exportGroup } from '../lib/exportGroup'

export default function ExportButton({ groupId, onError, className = '' }) {
  const [busy, setBusy] = useState(false)
  const run = async () => {
    setBusy(true)
    try {
      await exportGroup(groupId)
    } catch (e) {
      onError(e.message)
    }
    setBusy(false)
  }
  return <button type="button" className={`btn ${className}`} disabled={busy} onClick={run}>{busy ? 'جارٍ التصدير...' : 'تصدير Excel'}</button>
}
