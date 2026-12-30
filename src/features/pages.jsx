import ResourcePage from '../components/ResourcePage'
import LinkedForm from './LinkedForm'
import LinkedNames from './LinkedNames'
import TeacherForm from './TeacherForm'
import TeacherSubjects from './TeacherSubjects'

const year = { path: 'academic-years', other: 'subjects', linksKey: 'subjects', idsKey: 'subjectIds',
  itemId: 'subjectId', itemName: 'subjectName', sortable: true, title: 'السنة الدراسية' }
const subject = { path: 'subjects', other: 'academic-years', linksKey: 'academicYears', idsKey: 'academicYearIds',
  itemId: 'academicYearId', itemName: 'academicYearName', title: 'المادة' }

const YearForm = (props) => <LinkedForm config={year} {...props} />
const SubjectForm = (props) => <LinkedForm config={subject} {...props} />

export const pages = [
  { to: 'years', nav: 'السنوات الدراسية', element: <ResourcePage key="y" title="السنوات الدراسية" path="academic-years" Form={YearForm}
      columns={[['الاسم', 'name'], ['الترتيب', 'sortOrder'], ['المواد', 'subjectsCount', (row) => <LinkedNames path="academic-years" id={row.id} listKey="subjects" nameKey="subjectName" empty="لا توجد مواد" />]]} /> },
  { to: 'subjects', nav: 'المواد', element: <ResourcePage key="s" title="المواد" path="subjects" Form={SubjectForm}
      columns={[['الاسم', 'name'], ['السنوات', 'academicYearsCount', (row) => <LinkedNames path="subjects" id={row.id} listKey="academicYears" nameKey="academicYearName" empty="لا توجد سنوات" />]]} /> },
  { to: 'teachers', nav: 'المدرسين', element: <ResourcePage key="t" title="المدرسين" path="teachers" Form={TeacherForm}
      searchHint="ابحث بالاسم أو الموبايل" columns={[['الاسم', 'fullName'], ['الموبايل', 'phone'], ['المواد', 'gradeSubjectsCount', (row) => <TeacherSubjects teacher={row} />]]} /> },
]
