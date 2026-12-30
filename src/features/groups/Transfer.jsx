import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Dialog } from '../../components/ui'
import { api } from '../../lib/api'
import { formatSlot } from '../../lib/groups'
import { useAllQuery } from './shared'

export default function Transfer({ group, student, onDone, onClose }) {
  const client = useQueryClient()
  const [target, setTarget] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  // the API only allows a move within the same teacher, subject and year
  const { data, error: loadError } = useAllQuery('groups', { teacherId: group.teacherId, academicYearId: group.academicYearId, subjectId: group.subjectId })
  const targets = data?.filter((g) => g.id !== group.id)

  const move = async () => {
    setBusy(true)
    setError('')
    try {
      const res = await api.send('POST', `groups/${group.id}/students/${student.studentId}/transfer`, { targetGroupId: Number(target) })
      onDone(res.message)
    } catch (e) {
      if (e.status === 404) return onDone(e.message, true)
      setError(e.message)
      setBusy(false)
    }
  }

  return (
    <Dialog title="نقل لمجموعة تانية" onClose={onClose}>
      <div className="space-y-3 text-sm">
        <p>{student.fullName} ({student.code})</p>
        <p className="text-muted">من: {group.name} · {group.schedules.map(formatSlot).join('، ')}</p>
        {!targets && !loadError && <p role="status" className="text-muted">جارٍ التحميل...</p>}
        {targets?.map((g) => (
          <label key={g.id} className="choice">
            <input type="radio" name="target" checked={target === g.id} onChange={() => setTarget(g.id)} />
            <span><b className="block">{g.name}</b><span className="text-muted">{g.schedules.map(formatSlot).join('، ')} · {g.studentsCount} طالب</span></span>
          </label>
        ))}
        {targets && !targets.length && <p>لا توجد مجموعات أخرى لنفس المدرس والمادة والسنة الدراسية</p>}
        {(error || loadError) && <p role="alert" className="note-error">{error || loadError.message}</p>}
        <div className="flex gap-2">
          <button className="btn-primary" disabled={!target || busy} onClick={move}>{busy ? 'جارٍ النقل...' : 'تأكيد النقل'}</button>
          <button className="btn" onClick={onClose}>إلغاء</button>
        </div>
      </div>
    </Dialog>
  )
}
