import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useParams, useSearchParams } from 'react-router-dom'
import BackButton from '../../components/BackButton'
import CancelAttendance from '../../components/CancelAttendance'
import Pager from '../../components/Pager'
import { Badge, Fields, Skeleton, useToast } from '../../components/ui'
import { DAYS, to12 } from '../../lib/groups'
import { Select, useGet } from '../groups/shared'

const NONE = { subjectId: '', teacherId: '', groupId: '', fromDate: '', toDate: '' }

// local calendar date as YYYY-MM-DD
const daysAgo = (n) => new Date(Date.now() - n * 86_400_000).toLocaleDateString('en-CA')

export default function History() {
  const { id } = useParams()
  const [url] = useSearchParams()
  const client = useQueryClient()
  const [filters, setFilters] = useState({ ...NONE, subjectId: url.get('subjectId') ?? '', groupId: url.get('groupId') ?? '' })
  const [paging, setPaging] = useState({ pageNumber: 1, pageSize: 10 })
  const [cancel, setCancel] = useState(null)
  const [toast, show] = useToast()
  const badRange = !!filters.fromDate && !!filters.toDate && filters.fromDate > filters.toDate
  const { data, error } = useGet(`attendance/students/${id}`, { ...filters, ...paging }, !badRange)

  const change = (patch) => {
    setFilters((f) => ({ ...f, ...patch }))
    setPaging((p) => ({ ...p, pageNumber: 1 }))
  }
  const options = data?.filterOptions
  const groups = options?.groups.filter((g) => (!filters.subjectId || g.subjectId == filters.subjectId) && (!filters.teacherId || g.teacherId == filters.teacherId))
  const teachers = options?.teachers.filter((t) => options.groups.some((g) => g.teacherId == t.id && (!filters.subjectId || g.subjectId == filters.subjectId)))

  // drop selections that no longer fit (another subject, or the last record was cancelled)
  useEffect(() => {
    if (!options) return
    const gone = (value, list) => value && !list.some((x) => x.id == value)
    if (gone(filters.subjectId, options.subjects)) change({ subjectId: '' })
    else if (gone(filters.teacherId, teachers)) change({ teacherId: '' })
    else if (gone(filters.groupId, groups)) change({ groupId: '' })
  })

  if (!data && error) return <p role="alert" className="note-error">{error.message} <BackButton fallback="/students" /></p>
  if (!data && !badRange) return <Skeleton />

  const rows = data?.attendance.items ?? []
  const active = Object.values(filters).filter(Boolean).length
  const empty = options && !options.groups.length

  return (
    <section className="space-y-4 text-sm">
      <BackButton fallback={`/students/${id}`} />
      {data && (
        <header className="space-y-1">
          <h1 className="text-2xl font-bold">سجل حضور {data.studentName} {!data.isStudentActive && <Badge tone="off">طالب موقوف</Badge>}</h1>
          <p className="text-muted">الكود: {data.studentCode} · {data.currentAcademicYearName}</p>
          <p className="font-medium">إجمالي مرات الحضور: {data.attendance.totalCount}</p>
        </header>
      )}
      <fieldset className="space-y-4 rounded-xl border border-line bg-surface p-4">
        <legend className="px-1 text-base font-bold">الفلاتر{active > 0 && ` (${active})`}</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          <Select label="المادة" all disabled={empty} value={filters.subjectId} options={options?.subjects.map((s) => [s.id, s.name])}
            onChange={(e) => change({ subjectId: e.target.value })} />
          <Select label="المدرس" all disabled={empty} value={filters.teacherId} options={teachers?.map((t) => [t.id, t.name])}
            onChange={(e) => change({ teacherId: e.target.value })} />
          <Select label="المجموعة" all disabled={empty} value={filters.groupId} options={groups?.map((g) => [g.id, `${g.name}${g.isActive ? '' : ' (موقوفة)'}`])}
            onChange={(e) => change({ groupId: e.target.value })} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {[['fromDate', 'من تاريخ'], ['toDate', 'إلى تاريخ']].map(([key, label]) => (
            <label key={key} className="flex flex-col gap-2">
              <span>{label}</span>
              <input type="date" className="input" value={filters[key]} onChange={(e) => change({ [key]: e.target.value })} />
            </label>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {[[7, 'آخر 7 أيام'], [30, 'آخر 30 يوم']].map(([days, label]) => (
            <button key={days} type="button" className={filters.fromDate === daysAgo(days - 1) && filters.toDate === daysAgo(0) ? 'btn-primary' : 'btn'}
              onClick={() => change({ fromDate: daysAgo(days - 1), toDate: daysAgo(0) })}>{label}</button>
          ))}
          <button type="button" className="btn ms-auto" disabled={!active} onClick={() => change(NONE)}>مسح الفلاتر</button>
        </div>
      </fieldset>
      {badRange && <p role="alert" className="note-error">تاريخ البداية لا يمكن أن يكون بعد تاريخ النهاية</p>}
      {data && error && <p role="alert" className="note-error">{error.message}</p>}
      {data && !rows.length && <p className="rounded-xl border border-line bg-surface p-8 text-center text-muted">{active ? 'لا يوجد سجل حضور مطابق للفلاتر المختارة' : 'لا يوجد سجل حضور مسجل لهذا الطالب بعد'}</p>}
      <ul className="space-y-3">
        {rows.map((r) => (
          <li key={r.attendanceId} className="space-y-3 rounded-xl border border-line bg-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <b className="text-base">{DAYS[r.dayOfWeek]} <bdi>{r.sessionDate}</bdi></b>
              <button className="btn text-danger" onClick={() => setCancel(r)}>إلغاء السجل</button>
            </div>
            <Fields items={[['وقت التسجيل', to12(r.attendedTime)], ['المادة', r.subjectName], ['المدرس', r.teacherName],
              ['المجموعة', <span key="g">{r.groupName} {!r.isGroupActive && <Badge tone="off">موقوفة</Badge>}</span>]]} />
          </li>
        ))}
      </ul>
      <Pager page={paging.pageNumber} pages={data?.attendance.totalPages} total={data?.attendance.totalCount} size={paging.pageSize}
        onPage={(pageNumber) => setPaging((p) => ({ ...p, pageNumber }))} onSize={(pageSize) => setPaging({ pageNumber: 1, pageSize })} />
      {cancel && (
        <CancelAttendance attendanceId={cancel.attendanceId} onClose={() => setCancel(null)}
          items={[['الطالب', `${data.studentName} (${data.studentCode})`], ['المادة', cancel.subjectName], ['المدرس', cancel.teacherName],
            ['المجموعة', cancel.groupName], ['اليوم', `${DAYS[cancel.dayOfWeek]} ${cancel.sessionDate}`], ['الوقت', to12(cancel.attendedTime)]]}
          onDone={(message, missing) => {
            setCancel(null)
            show(message, missing && 'warn')
            if (!missing && rows.length === 1 && paging.pageNumber > 1) setPaging((p) => ({ ...p, pageNumber: p.pageNumber - 1 }))
            client.invalidateQueries()
          }} />
      )}
      {toast}
    </section>
  )
}
