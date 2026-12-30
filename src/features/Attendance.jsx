import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import CancelAttendance from '../components/CancelAttendance'
import { Badge, Dialog, Fields, useToast } from '../components/ui'
import { api } from '../lib/api'
import { checkInWindow, formatSlot, normalizeCode, to12 } from '../lib/groups'

function Scanner({ onRead, onFail }) {
  const handlers = useRef({ onRead, onFail })
  useEffect(() => {
    let scanner, closed = false, read = false
    const stop = () => scanner?.isScanning && scanner.stop().then(() => scanner.clear()).catch(() => {})
    ;(async () => {
      const { Html5Qrcode } = await import('html5-qrcode')
      if (closed) return
      scanner = new Html5Qrcode('qr-reader')
      await scanner.start({ facingMode: 'environment' }, { fps: 10, qrbox: 200 }, (text) => {
        if (read) return // one lookup per scan
        read = true
        handlers.current.onRead(text)
      }, () => {})
      if (closed) stop()
    })().catch(() => !closed && handlers.current.onFail())
    return () => { closed = true; stop() }
  }, [])
  return <div id="qr-reader" className="max-w-sm overflow-hidden rounded-xl" />
}

export default function Attendance() {
  const client = useQueryClient()
  const [code, setCode] = useState('')
  const [scanning, setScanning] = useState(false)
  const [found, setFound] = useState(null)
  const [problem, setProblem] = useState('')
  const [pending, setPending] = useState(null) // group awaiting confirmation
  const [busy, setBusy] = useState(false)
  const [cancel, setCancel] = useState(null)
  const [toast, show] = useToast()
  const request = useRef(0) // ignore answers to an older lookup
  const [, setTick] = useState(0)
  // redraw so the button opens and closes on time while the page stays open
  useEffect(() => {
    const timer = setInterval(() => setTick((n) => n + 1), 15_000)
    return () => clearInterval(timer)
  }, [])

  const lookup = async (raw) => {
    const mine = ++request.current
    setFound(null); setProblem('')
    const clean = normalizeCode(raw)
    if (!clean) return setProblem('كود غير صالح: ده مش كارت طالب')
    try {
      const data = await api.get(`attendance/lookup/${clean}`)
      if (mine === request.current) setFound(data)
    } catch (e) { if (mine === request.current) setProblem(e.message) }
  }
  const reset = () => { request.current++; setFound(null); setProblem(''); setCode(''); setScanning(false) }
  const checkIn = async () => {
    // the confirm dialog may have stayed open past the end of the class
    if (!checkInWindow(pending.schedules, found.todayDate).open) {
      setPending(null)
      return show('انتهى وقت تسجيل الحضور', 'warn')
    }
    setBusy(true)
    try {
      const res = await api.send('POST', 'attendance/check-in', { studentId: Number(found.student.id), groupId: Number(pending.groupId) })
      show(res.message)
      setFound((f) => ({ ...f, groups: f.groups.map((g) => (g.groupId === pending.groupId ? { ...g, isAttendedToday: true, attendedTime: res.data.attendedTime, attendanceId: res.data.attendanceId } : g)) }))
      client.invalidateQueries()
    } catch (e) {
      show(e.message, e.status === 409 ? 'warn' : true)
      setPending(null) // the dialog reads the student that the new lookup clears
      await lookup(found.student.code)
    }
    setPending(null); setBusy(false)
  }
  const s = found?.student
  const today = found && new Date(`${found.todayDate}T12:00`).toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <section className="space-y-4 text-sm">
      <h1 className="text-2xl font-bold">الحضور</h1>
      <div className="flex flex-wrap gap-2">
        <button className="btn-primary" onClick={() => { reset(); setScanning(!scanning) }}>{scanning ? 'إغلاق الكاميرا' : 'مسح QR'}</button>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setScanning(false); lookup(code) }}>
          <input className="input max-w-40" aria-label="كود الطالب" placeholder="كود الطالب" inputMode="numeric" onFocus={(e) => e.target.select()} value={code} onChange={(e) => setCode(e.target.value)} />
          <button className="btn">ابحث</button>
        </form>
      </div>
      {scanning && <Scanner onRead={(text) => { setScanning(false); lookup(text) }}
        onFail={() => { setScanning(false); setProblem('تعذر فتح الكاميرا. اسمح باستخدامها أو ابحث بالكود.') }} />}
      {problem && (
        <div className="flex flex-wrap items-center gap-3">
          <p role="alert" className="note-error">{problem}</p>
          <button className="btn" onClick={() => { reset(); setScanning(true) }}>تاني مسح</button>
        </div>
      )}
      {s && (
        <div key={s.code} className="enter space-y-3">
          <div className="space-y-3 rounded-xl border border-line bg-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold">{s.fullName}</h2>
            </div>
            <Fields items={[['الكود', s.code], ['السنة الدراسية', s.currentAcademicYearName], ['تاريخ اليوم', today]]} />
            {!s.isActive && <p role="alert" className="note-error">الطالب موقوف ولا يمكن تسجيل حضوره</p>}
            {!found.groups.length && <p className="text-muted">الطالب غير مشترك في أي مجموعة مفعلة.</p>}
          </div>
          {found.groups.map((g) => {
            const time = checkInWindow(g.schedules, found.todayDate)
            return (
            <div key={g.groupId} className="space-y-3 rounded-xl border border-line bg-surface p-4">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold">{g.groupName}</h3>
                {g.isScheduledToday && <Badge>اليوم معادها</Badge>}
              </div>
              <Fields items={[['المادة', g.subjectName], ['المدرس', g.teacherName], ['المواعيد', g.schedules.map(formatSlot).join('، ')]]} />
              {g.isAttendedToday
                ? (
                  <div className="flex flex-wrap gap-2">
                    <button className="btn" disabled>تم التسجيل اليوم {g.attendedTime && to12(g.attendedTime)}</button>
                    {g.attendanceId != null && <button className="btn text-danger" onClick={() => setCancel(g)}>إلغاء الحضور</button>}
                  </div>
                )
                : (
                  <>
                    {/* church rule: only on the group's own day; the server still accepts make-ups */}
                    {!g.isScheduledToday && <p className="note-warn">النهارده مش يوم مجموعتك، لا يمكن تسجيل الحضور.</p>}
                    {g.isScheduledToday && time.opensAt && <p className="note-warn">تسجيل الحضور يبدأ الساعة {to12(time.opensAt)}</p>}
                    {g.isScheduledToday && time.closedAt && <p className="note-warn">انتهى وقت تسجيل الحضور الساعة {to12(time.closedAt)}</p>}
                    <button className="btn-primary" disabled={!s.isActive || !g.isScheduledToday || !time.open} onClick={() => setPending(g)}>تسجيل حضور اليوم</button>
                  </>
                )}
            </div>
            )
          })}
        </div>
      )}
      {pending && (
        <Dialog title="تأكيد الحضور" onClose={() => setPending(null)}>
          <p>{s.fullName} ({s.code})</p>
          <p>{pending.groupName} - {pending.subjectName} - {pending.teacherName}</p>
          <p className="mb-3">{today}</p>
          <div className="flex gap-2">
            <button className="btn-primary" disabled={busy} onClick={checkIn}>{busy ? 'جارٍ التسجيل...' : 'تأكيد الحضور'}</button>
            <button className="btn" onClick={() => setPending(null)}>إلغاء</button>
          </div>
        </Dialog>
      )}
      {cancel && (
        <CancelAttendance attendanceId={cancel.attendanceId} onClose={() => setCancel(null)}
          items={[['الطالب', `${s.fullName} (${s.code})`], ['المجموعة', cancel.groupName], ['المادة', cancel.subjectName],
            ['اليوم', today], ['الوقت', cancel.attendedTime && to12(cancel.attendedTime)]]}
          onDone={(message, missing) => {
            const groupId = cancel.groupId
            setCancel(null)
            show(message, missing && 'warn')
            client.invalidateQueries()
            if (missing) return lookup(s.code)
            setFound((f) => f && { ...f, groups: f.groups.map((g) => (g.groupId === groupId ? { ...g, isAttendedToday: false, attendanceId: null, attendedTime: null } : g)) })
          }} />
      )}
      {toast}
    </section>
  )
}
