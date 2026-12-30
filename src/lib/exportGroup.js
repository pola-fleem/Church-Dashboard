import { api } from './api'

// every value is written as text, so phones and national IDs keep their leading zeros and all digits
const cell = (value) => ({ type: String, value: String(value ?? '') })
const head = (value) => ({ ...cell(value), fontWeight: 'bold', backgroundColor: '#e3efec' })

export async function exportGroup(id) {
  const [{ default: writeExcelFile }, g] = await Promise.all([import('write-excel-file/browser'), api.get(`groups/${id}`)])
  const students = [
    ['الكود', 'الاسم', 'الرقم القومي', 'التليفون', 'تليفون ولي الأمر', 'تاريخ الانضمام'].map(head),
    ...g.students.map((s) => [s.code, s.fullName, s.nationalId, s.phone, s.parentPhone, s.joinedAt?.slice(0, 10)].map(cell)),
  ]
  await writeExcelFile(students, { sheet: 'الطلاب', columns: [10, 32, 20, 16, 18, 16].map((width) => ({ width })), rightToLeft: true }).toFile(`${g.name.replace(/[\\/:*?"<>|]/g, '-')}.xlsx`)
}
