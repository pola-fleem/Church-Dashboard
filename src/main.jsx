import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { pages } from './features/pages'
import CreateGroup from './features/groups/CreateGroup'
import GroupDetails from './features/groups/GroupDetails'
import GroupsPage from './features/groups/GroupsPage'
import Menu from './components/Menu'
import StudentsPage from './features/students/StudentsPage'
import StudentDetails from './features/students/StudentDetails'
import BulkStudents from './features/students/BulkStudents'
import Attendance from './features/Attendance'
import { Home, Timetable } from './features/schedule'
import Settings from './features/Settings'
import History from './features/students/History'
import { watchDevice } from './lib/theme'
import Login from './features/Login'
import ProtectedRoute from './components/ProtectedRoute'
import './index.css'

watchDevice()

// Cached for 5 minutes; any save or delete marks everything stale.
const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 5 * 60_000, refetchOnWindowFocus: false, retry: 1, networkMode: 'always' } },
})

function Layout() {
  const { pathname } = useLocation()
  return (
    <div className="lg:flex lg:min-h-dvh">
      <Menu />
      <main className="mx-auto w-full max-w-5xl min-w-0 p-4 md:p-8">
        {/* the key replays the soft entrance on every new page */}
        <div key={pathname} className="enter">
        <Routes>
          {pages.map((p) => <Route key={p.to} path={p.to} element={p.element} />)}
          <Route path="groups" element={<GroupsPage />} />
          <Route path="groups/new" element={<CreateGroup />} />
          <Route path="groups/:id" element={<GroupDetails />} />
          <Route path="students" element={<StudentsPage />} />
          <Route index element={<Home />} />
          <Route path="timetable" element={<Timetable />} />
          <Route path="students/bulk" element={<BulkStudents />} />
          <Route path="students/:id" element={<StudentDetails />} />
          <Route path="students/:id/attendance" element={<History />} />
          <Route path="attendance" element={<Attendance />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </div>
      </main>
    </div>
  )
}

createRoot(document.getElementById('root')).render(
  <QueryClientProvider client={queryClient}>
  <BrowserRouter>
    <Routes>
      <Route path="login" element={<Login />} />
      <Route path="*" element={<ProtectedRoute><Layout /></ProtectedRoute>} />
    </Routes>
  </BrowserRouter>
  </QueryClientProvider>,
)
