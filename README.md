# Church Dashboard (إدارة الخدمة)

An Arabic, right-to-left admin dashboard for a church service: academic years, subjects, teachers, groups, students and attendance. This repository is the frontend.

## Contents
1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [Getting started](#getting-started)
4. [Configuration and deployment](#configuration-and-deployment)
5. [Pages](#pages)
6. [Business rules](#business-rules)
7. [Project structure](#project-structure)
8. [How the code works](#how-the-code-works)
9. [API](#api)
10. [Design system](#design-system)
11. [Testing](#testing)
12. [Security](#security)
13. [Known limitations](#known-limitations)
14. [Troubleshooting](#troubleshooting)

## Features

**Sign in.** Every page except `/login` needs a session.

**Home and timetable.** Home shows the number of students, active groups, teachers and today's sessions, followed by today's schedule. The timetable shows one day of the week at a time.

**Academic years, subjects and teachers.** Add, edit, search, deactivate, reactivate and delete. If deleting is refused because of linked data, the app offers to deactivate instead. Years and subjects are linked with checkboxes. Teachers are assigned to subject and year pairs.

**Groups**
- Filter by name, teacher, academic year, subject and day.
- Create a group with one or more weekly times, and add students from an Excel file or by searching registered students.
- Edit, deactivate, reactivate and delete.
- Add, remove or transfer students.
- Export a group's students to Excel.

**Students**
- Add one student, or several one after another with "حفظ وإضافة آخر".
- Bulk add up to 200, typed or from Excel.
- Edit, deactivate, reactivate and delete permanently.
- A details page with profile, groups and attendance history.
- Printable QR cards, for one student or all students matching the current search and filters.

**Attendance**
- Scan a QR card or type the student code.
- Confirm each check-in, and cancel it if needed.
- History per student, filtered by subject, teacher, group and date.

**Settings**
- Theme: automatic (follows the device), light or dark.
- Sign out.
- [Term reset](#term-reset).

## Tech stack
| Tool | Used for |
|---|---|
| React 19 (JavaScript) | UI |
| Vite 6 | Dev server and build |
| Tailwind CSS 4 | Styling |
| React Router 7 | Routing |
| TanStack Query 5 | Server data and caching |
| `qrcode.react` | Drawing QR codes |
| `html5-qrcode` 2.3.8 | Scanning with the camera |
| `write-excel-file` 4.1.12 | Excel export |

## Getting started
Requires Node.js 20 or newer. You also need an account on the backend to sign in.

```bash
npm install
npm run dev       # development server
npm test          # logic tests
npm run build     # production build in dist/
npm run preview   # serve the production build locally
```

Run `npm install` again whenever `package.json` changes.

The development server talks to the **real backend**. Anything you save or delete there is real.

## Configuration and deployment
| Environment | How `/api` reaches the backend |
|---|---|
| Development | Proxy in `vite.config.js` |
| Vercel | Rewrite in `vercel.json`, which also makes page refresh work |
| Other hosts | Set `VITE_API_URL` to the backend address (see `.env.example`). The backend must allow CORS, and the host must serve `index.html` for every route |

- Camera scanning needs **HTTPS** (`localhost` is fine).
- Never put secrets in a `VITE_` variable. They are copied into the public JavaScript.

## Pages
| Route | Page |
|---|---|
| `/login` | Sign in |
| `/` | Home |
| `/timetable` | Weekly timetable |
| `/years` | Academic years |
| `/subjects` | Subjects |
| `/teachers` | Teachers |
| `/groups` | Groups |
| `/groups/new` | Create a group |
| `/groups/:id` | Group details |
| `/students` | Students |
| `/students/bulk` | Bulk add students |
| `/students/:id` | Student details |
| `/students/:id/attendance` | Attendance history (accepts `?groupId=` and `?subjectId=`) |
| `/attendance` | Check-in |
| `/settings` | Theme, sign out and term reset |

Unknown routes go to Home.

## Business rules

### Validation
| Field | Rule |
|---|---|
| National ID | 14 digits |
| Student phone | Egyptian mobile: `010`, `011`, `012` or `015`, 11 digits |
| Parent phone | Optional. An unusual number gives a warning |
| Teacher phone | Required. The backend checks the format |
| Schedule | At least one time. End after start. No overlap on the same day |
| Excel file | `.xlsx`, up to 5 MB |

Excel columns: `الاسم`, `التليفون`, `الرقم القومي`, and optionally `تليفون ولي الأمر`.

Arabic digits are accepted. In student phones, `+20`, `0020` and a missing leading `0` are corrected.

### Groups and students
- A student cannot be in two active groups with the same teacher, subject and year.
- A transfer is only possible between groups with the same teacher, subject and year.
- A group's academic year cannot be changed while it has students.
- A student's academic year cannot be changed while they are in an active group.
- A new student is added from the students pages, or through Excel while creating a group.

### Attendance
- Check-in is open **only on the group's day, from 30 minutes before the start until the end time**. With no end time, it stays open until midnight.
- A deactivated student cannot be checked in.
- "Today" for check-in comes from the server, but the time comes from the device clock. Home and the timetable use the device date.
- The time and day rule is enforced **by the screen only**.

### Term reset
Permanently deletes **all groups, weekly times, student links and attendance records**. Students (with their codes and QR cards), teachers, subjects and academic years stay.

The user opens a popup from **الإعدادات** and types `RESET`, which is sent as `{ "confirmText": "RESET" }`. On success the four deleted counts are shown. On failure the popup stays open with the server's message.

There is no undo. Take a database backup first.

### Messages
**Red** is an error. **Yellow** is a warning, such as a duplicate or unusual national ID, and does not block saving.

## Project structure
```
src/
  main.jsx              Routes, layout and query client
  index.css             Theme, shared styles and motion
  lib/
    api.js              Fetch wrapper and ApiError
    auth.js             Session storage and sign out
    groups.js           Validation, schedules, check-in window, phones, codes
    theme.js            Light and dark theme
    payload.js          Teacher request body
    exportGroup.js      Excel export
    *.test.js           Logic tests
  hooks/
    useList.js          Search, filters and pages for lists
  components/
    ui.jsx              Icons, dialog, confirm, toast, badge, fields
    ProtectedRoute.jsx  Sends signed-out users to /login
    Menu.jsx            Sidebar and mobile menu
    Logo.jsx            Round church logo
    ResourcePage.jsx    Shared page for years, subjects and teachers
    FormModal.jsx       Dialog with a form
    Pager.jsx           Pagination
    BackButton.jsx
    ExportButton.jsx
    CancelAttendance.jsx
  features/
    Login.jsx
    Settings.jsx        Theme, sign out and term reset
    Attendance.jsx      Scanner and check-in
    schedule.jsx        Home and timetable
    pages.jsx           Setup for years, subjects and teachers
    LinkedForm.jsx      Year and subject form
    LinkedNames.jsx     Linked names in tables
    TeacherForm.jsx
    TeacherSubjects.jsx
    groups/             GroupsPage, CreateGroup, GroupDetails, Transfer,
                        ManualStudent, shared (pickers, form fields, QR cards)
    students/           StudentsPage, StudentDetails, StudentForm,
                        BulkStudents, History
public/                 logo.webp, favicon.png, apple-touch-icon.png
```

## How the code works
- **Requests:** all go through `lib/api.js`, which adds the session token. The backend answers `{ success, message, data, errors }`. A failure becomes an `ApiError` with the status and message.
- **Session:** the token is kept in `localStorage` for one day, or less if it expires sooner. A `401` clears it and returns to the sign-in page. Signing out reloads the app, which also drops cached data and drafts. It does not cancel the token on the server.
- **Caching:** data stays fresh for 5 minutes. A save or delete marks it stale. Changes made by another user can take up to 5 minutes to appear.
- **Lists:** search, filters and page number are remembered while you move around, and cleared by a refresh.
- **Drafts:** the create-group and bulk-add drafts are kept in memory only, because they contain national IDs. The browser warns before a refresh.
- **Conflicts:** a duplicate enrollment is told apart from a time clash by the text `نفس المدرس` in the `409` message. If the backend changes that wording, update `lib/groups.js`.

## API
The app uses 37 endpoints. All paths start with `/api`.

| Area | Endpoints |
|---|---|
| Sign in | `POST /auth/login` |
| Academic years | `GET /academic-years` · `POST /academic-years` · `PUT /academic-years/{id}` · `DELETE /academic-years/{id}` · `GET /academic-years/{id}/subjects` |
| Subjects | `GET /subjects` · `POST /subjects` · `PUT /subjects/{id}` · `DELETE /subjects/{id}` · `GET /subjects/{id}/academic-years` |
| Teachers | `GET /teachers` · `POST /teachers` · `PUT /teachers/{id}` · `DELETE /teachers/{id}` · `GET /teachers/{id}/grade-subjects` |
| Groups | `GET /groups` · `POST /groups` · `GET /groups/{id}` · `PUT /groups/{id}` · `DELETE /groups/{id}` · `POST /groups/students/import-preview` · `POST /groups/{id}/students` · `DELETE /groups/{id}/students/{studentId}` · `POST /groups/{id}/students/{studentId}/transfer` |
| Students | `GET /students` · `POST /students` · `PUT /students/{id}` · `DELETE /students/{id}` · `GET /students/{id}/groups` · `POST /students/bulk/import-preview` · `POST /students/bulk` |
| Attendance | `GET /attendance/lookup/{code}` · `POST /attendance/check-in` · `GET /attendance/students/{studentId}` · `DELETE /attendance/{attendanceId}` |
| Settings | `POST /settings/reset-term` |

## Design system
- **Font:** Alexandria, loaded from Google Fonts.
- **Colors:** defined in `src/index.css`; the brand color is `#14544c`. Use `side` for the menu, `surface` for cards, `accent` for brand-colored text and `brand` for backgrounds under white text.
- **Dark theme:** `data-theme="dark"` on `<html>` swaps the color values. `index.html` applies it before the first paint. Printed QR cards stay white.
- **Shared classes:** `btn`, `btn-primary`, `input`, `choice`, `note-error`, `note-warn`, `enter`.
- **Layout:** right-to-left, down to 320px wide. From 1024px there is a fixed sidebar; below that, a top bar with a side menu.
- **Motion:** short and calm, for pages, messages, the side menu and buttons. It is turned off when the device asks for reduced motion.

## Testing
`npm test` runs 13 tests of the logic: schedules, the check-in window, phones, drafts, warnings, attendance codes, the session, request bodies and the API wrapper.

There are no automated screen tests.

## Security
- Real protection must be on the backend. The sign-in page only controls what the screen shows.
- There are no roles. Anyone who signs in can do everything, including the term reset.
- Student data includes national IDs and phone numbers. Exported Excel files contain them too, so share them carefully.
- The duplicate check sends the national ID in the address of a search request, so it may appear in server logs.
- Try delete, cancel and term reset with invented data only.

## Known limitations
| Limitation | Needs |
|---|---|
| Term reset returned a server error in one live attempt; not yet confirmed fixed | Test with a backup, check server logs |
| Temporary: a failed term reset shows the raw server answer (`details` in `Settings.jsx`) | Remove once fixed |
| The check-in day and time rule is not enforced by the server | Backend check |
| Lists of years, subjects, teachers and students make one extra request per row | Backend to include names and groups in lists |
| No absence list or attendance percentages | Backend session records |
| No moving students up a year | Backend support |
| A failed filter request on attendance history replaces the whole page | Frontend fix |
| Years, subjects and teachers pages have their own message popup, without the fade | Use the shared `useToast` |
| Changing year or subject links might drop links to deactivated items (unconfirmed) | Test on the live API |
| `npm audit` reports moderate warnings from the Excel library's dependencies | Update `write-excel-file` |

## Troubleshooting
| Problem | Fix |
|---|---|
| `Failed to resolve import` | Run `npm install`, then restart `npm run dev` |
| `404` on refresh after deployment | Make the host serve `index.html` for every route |
| Camera does not open | Use HTTPS or `localhost` and allow camera access, or type the code |
| "تعذر الاتصال بالخادم" | Check the internet connection, the backend and CORS |
| Sent back to sign in | The session lasts one day at most. Sign in again |
| Old icon in the browser tab | `Ctrl + F5` |
