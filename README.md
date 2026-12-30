# Church Dashboard (إدارة الخدمة)

An Arabic, right-to-left admin dashboard for managing academic years, subjects, teachers, groups, students and attendance. It is the frontend for the ChurchCenter API at `https://church.doasp.net`.

> **Status:** features are complete except authentication. Do not use real data until login is in place on both the frontend and the backend.

## Contents
1. [Tech stack](#tech-stack)
2. [Getting started](#getting-started)
3. [Configuration and deployment](#configuration-and-deployment)
4. [Pages](#pages)
5. [Features](#features)
6. [Business rules](#business-rules)
7. [Project structure](#project-structure)
8. [How the code works](#how-the-code-works)
9. [API endpoints](#api-endpoints)
10. [Design system](#design-system)
11. [Testing](#testing)
12. [Security](#security)
13. [Authentication: next step](#authentication-next-step)
14. [Known limitations](#known-limitations)
15. [Troubleshooting](#troubleshooting)

## Tech stack
| Tool | Used for |
|---|---|
| React 19 (JavaScript) | UI |
| Vite 6 | Dev server and build |
| Tailwind CSS 4 | Styling |
| React Router 7 | Routing |
| TanStack Query 5 | Server data caching |
| `qrcode.react` | Drawing QR codes |
| `html5-qrcode` 2.3.8 | Camera QR scanning |
| `write-excel-file` 4.1.12 | Excel export |

## Getting started
Requires Node.js 20 or newer.

```bash
npm install
npm run dev       # development server
npm test          # logic tests
npm run build     # production build in dist/
npm run preview   # serve the production build locally
```

Run `npm install` again whenever `package.json` changes.

## Configuration and deployment
| Environment | How `/api` reaches the backend |
|---|---|
| Development | Proxy in `vite.config.js` |
| Vercel | Rewrite in `vercel.json`, which also makes page refresh work |
| Other hosts | Set `VITE_API_URL` to the backend address. The backend must allow CORS, and the host must serve `index.html` for every route |

- Camera scanning needs **HTTPS** (`localhost` is fine).
- Never put secrets in a `VITE_` variable. Vite copies them into the public JavaScript.
- The Vercel rewrite has not been tested on a real deployment.

## Pages
| Route | Page |
|---|---|
| `/` | Home |
| `/timetable` | Weekly timetable |
| `/years` | Academic years |
| `/subjects` | Subjects |
| `/teachers` | Teachers |
| `/groups` | Groups list |
| `/groups/new` | Create group |
| `/groups/:id` | Group details |
| `/students` | Students list |
| `/students/bulk` | Bulk add students |
| `/students/:id` | Student details |
| `/students/:id/attendance` | Attendance history (accepts `?groupId=` and `?subjectId=`) |
| `/attendance` | Attendance check-in |
| `/settings` | Settings and term reset |

Unknown routes redirect to Home.

## Features

### Home and timetable
- Home shows the number of students, active groups and teachers, plus today's sessions.
- The timetable shows one day at a time, chosen from a list, ordered by start time.

### Academic years, subjects and teachers
- Add, edit, search, deactivate, reactivate and delete.
- If deletion is refused because of linked data (`409`), the app offers to deactivate instead.
- Deactivated items are hidden until "عرض غير المفعل" is ticked.
- Years and subjects are linked to each other with checkboxes.
- Teachers need a name and a phone number. They are assigned to subject and year pairs.

### Groups
- Filters: name, teacher, academic year, subject and day. Deactivated groups are shown by default.
- Create: name, optional term, year, subject, teacher and one or more weekly times.
- Students are added during creation by Excel upload or by searching registered students. The draft can be edited before saving.
- Edit, deactivate, reactivate and delete.
- Add registered students, remove them, or transfer them to another group.
- Export a group's students to Excel.

### Students
- Add one student, with "حفظ وإضافة آخر" for entering several.
- Bulk add, manually or from Excel, up to 200 at once.
- Edit, deactivate, reactivate and permanently delete.
- Details page with profile, groups and attendance history.
- QR card for one student, or all students matching the current search and filters. Cards can be printed.

### Attendance
- Scan a QR card or type the student code (Latin or Arabic digits).
- Check-in opens 30 minutes before the class starts and closes at its end time.
- Confirm before check-in. Cancel a check-in afterwards.
- History per student with filters for subject, teacher, group and date range, plus "last 7 days" and "last 30 days".

### Appearance
In **الإعدادات** choose automatic (follows the device, the default), light or dark. The choice is saved in that browser. Printed QR cards stay white.

### Term reset
Deletes **all groups and all attendance**. Students, teachers, subjects and academic years stay. It requires:
1. Ticking the backup box.
2. Typing `RESET` on the screen.
3. Typing the server's confirmation word, which is sent to the backend and is not stored in the code.
4. A final confirmation.

There is no undo, and attendance cannot be exported.

## Business rules

### Validation
| Field | Rule |
|---|---|
| National ID | 14 digits |
| Student phone | Egyptian mobile: `010`, `011`, `012` or `015`, 11 digits |
| Teacher phone | Required in the form; checked by the backend |
| Phone input | Arabic digits, `+20`, `0020` and a missing leading `0` are normalized for students |
| Schedule | At least one slot; end after start; no overlap on the same day |
| Excel file | `.xlsx`, up to 5 MB |

Excel columns: `الاسم`, `التليفون`, `الرقم القومي`, and optionally `تليفون ولي الأمر`.

### Groups and students
- A student cannot be in two active groups with the same teacher, subject and year.
- Transfer is only allowed between groups with the same teacher, subject and year.
- The academic year of a group with students cannot be changed.
- The academic year of a student in an active group cannot be changed.
- A brand new student is added in **الطلاب** first (or while importing a new group from Excel), then searched for inside the group.

### Attendance
- Check-in is allowed only **on the group's day, from 30 minutes before the start until the end time**. A slot with no end time stays open until midnight. The time comes from the device clock. This is enforced by the screen only; the backend still accepts check-ins outside it.
- "Today" for attendance comes from the server. Home and timetable use the device date.
- A deactivated student cannot be checked in.

### Messages
- **Red** means an error.
- **Yellow** means a warning, such as a duplicate or unusual national ID. Warnings do not block saving.

## Project structure
```
src/
  main.jsx              Routes and query client
  index.css             Theme and shared styles
  lib/
    api.js              Fetch wrapper and ApiError
    auth.js             Token storage, ready for login
    groups.js           Validation, schedules, check-in window, phones, codes
    theme.js            Light and dark theme
    payload.js          Teacher request body
    exportGroup.js      Excel export
    *.test.js           Logic tests
  hooks/
    useList.js          Search, filters and pagination for lists
  components/
    ui.jsx              Icons, Dialog, confirm, toast, badge, fields
    Pager.jsx           Pagination
    FormModal.jsx       Dialog with a form
    ResourcePage.jsx    Shared page for years, subjects and teachers
    BackButton.jsx
    Menu.jsx            Sidebar and mobile menu
    CancelAttendance.jsx
    ExportButton.jsx
  features/
    pages.jsx           Years, subjects and teachers setup
    LinkedForm.jsx      Year and subject form
    LinkedNames.jsx     Linked names in tables
    TeacherForm.jsx
    TeacherSubjects.jsx
    schedule.jsx        Home and timetable
    Attendance.jsx      Scanner and check-in
    Settings.jsx        Appearance and term reset
    groups/             GroupsPage, CreateGroup, GroupDetails, Transfer,
                        ManualStudent (used by bulk add), shared
    students/           StudentsPage, StudentDetails, StudentForm,
                        BulkStudents, History
public/logo.webp        Church logo
public/favicon.png      Browser tab icon
```

## How the code works
- **API calls:** every request goes through `lib/api.js`. The backend answers `{ success, message, data, errors }`, and failures become an `ApiError` with a status and an Arabic message.
- **Caching:** data is fresh for 5 minutes. A save or delete marks it stale, so changes by another user can take up to 5 minutes to appear.
- **Lists:** `useList` keeps search, filters and page number while you move around. A full refresh clears them.
- **Drafts:** the create-group and bulk-add drafts are kept in memory only, because they contain national IDs. The browser warns before a refresh.
- **409 errors:** a duplicate enrollment is told apart from a time clash by the text `نفس المدرس` in the message. If the backend changes that wording, update `lib/groups.js`.

## API endpoints
The app uses 36 endpoints. All paths start with `/api`.

| Area | Endpoints |
|---|---|
| Academic years | `GET /academic-years` · `POST /academic-years` · `PUT /academic-years/{id}` · `DELETE /academic-years/{id}` · `GET /academic-years/{id}/subjects` |
| Subjects | `GET /subjects` · `POST /subjects` · `PUT /subjects/{id}` · `DELETE /subjects/{id}` · `GET /subjects/{id}/academic-years` |
| Teachers | `GET /teachers` · `POST /teachers` · `PUT /teachers/{id}` · `DELETE /teachers/{id}` · `GET /teachers/{id}/grade-subjects` |
| Groups | `GET /groups` · `POST /groups` · `GET /groups/{id}` · `PUT /groups/{id}` · `DELETE /groups/{id}` · `POST /groups/students/import-preview` · `POST /groups/{id}/students` · `DELETE /groups/{id}/students/{studentId}` · `POST /groups/{id}/students/{studentId}/transfer` |
| Students | `GET /students` · `POST /students` · `PUT /students/{id}` · `DELETE /students/{id}` · `GET /students/{id}/groups` · `POST /students/bulk/import-preview` · `POST /students/bulk` |
| Attendance | `GET /attendance/lookup/{code}` · `POST /attendance/check-in` · `GET /attendance/students/{studentId}` · `DELETE /attendance/{attendanceId}` |
| Settings | `POST /settings/reset-term` |

Not used: `GET` by ID for academic years, subjects, teachers and students.

API documentation: `https://church.doasp.net/swagger`

## Design system
- Font: Alexandria.
- Brand color `#14544c`; colors are defined in `src/index.css`.
- Dark theme: `data-theme="dark"` on `<html>` replaces the color values. All neutrals are shades of the brand teal. Use `side` for the menu, `surface` for cards, `accent` for brand-colored text and `brand` for backgrounds under white text. `index.html` sets the theme before the first paint.
- Shared classes: `btn`, `btn-primary`, `input`, `choice`, `note-error`, `note-warn`.
- Right-to-left layout, checked down to 320px wide.
- From 1024px wide: a sidebar that stays in place while the page scrolls. Below that: a top bar with a menu button that opens a side menu (`src/components/Menu.jsx`).
- Focus is shown with a soft shadow. Motion is short and calm, about a fifth of a second: pages and new messages fade in, the side menu slides, buttons press in. All of it is turned off when the device asks for reduced motion.

## Testing
`npm test` covers the logic: schedules, the check-in window, phones, draft validation, warnings, attendance codes, error types and the API wrapper.

There are **no automated screen tests** in the project. Screens were checked during development with temporary browser scripts and fake data.

## Security
- There is **no login yet**. Anyone who reaches the app or the API may read and change data.
- Student data includes national IDs and phone numbers.
- Real protection must be on the backend. Hiding a button in the frontend protects nothing.
- Exported Excel files contain national IDs. Share them carefully.
- Test delete, cancel and term reset with invented data only.

## Authentication: next step
Needed from the backend:
1. Login, logout and current-user endpoints.
2. Cookie (preferred: `HttpOnly`, `Secure`, `SameSite`, with CSRF protection) or Bearer token, and the session length.
3. Roles and permissions, especially for attendance, delete and term reset.

Needed in the frontend:
- Login page and protected routes.
- Redirect to login on `401` (there is a `TODO` in `lib/api.js`).
- Send credentials with requests if cookies are used.
- On logout, clear cached data and unsaved drafts. A full page reload does both.

## Known limitations
| Limitation | Needs |
|---|---|
| Lists of years, subjects, teachers and students make one extra request per row | Backend to include names and groups in list responses |
| Attendance on a wrong day or time is blocked only on screen | Backend check |
| Changing year or subject links might drop links to deactivated items (unconfirmed) | Testing on the live API |
| A failed history filter request replaces the whole page | Frontend fix |
| No absence reports or attendance percentages | Backend session tracking |
| `npm audit` reports moderate warnings from the Excel library's dependencies | Update `write-excel-file` to 4.1.18 or newer |
| The term reset returned a server error in one live attempt | Backend investigation |

## Troubleshooting
| Problem | Fix |
|---|---|
| `Failed to resolve import` | Run `npm install`, then restart `npm run dev` |
| `404` on refresh after deployment | Configure the host to serve `index.html` for every route |
| Camera does not open | Use HTTPS or `localhost`, and allow camera access, or type the code |
| "تعذر الاتصال بالخادم" | Check the internet connection, backend status and CORS |
| Old icon still in the browser tab | `Ctrl + F5` |

## Login
- `/login` uses `POST /api/auth/login`. Every other page needs a session.
- The session is stored in `localStorage` for one day. **تسجيل الخروج** in **الإعدادات** ends the session on this device and reloads the app, which drops cached data and unsaved drafts. It does not cancel the token on the server.
- A `401` from the API clears the session and returns to the login page.
