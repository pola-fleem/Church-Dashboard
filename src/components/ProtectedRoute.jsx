import { Navigate, useLocation } from 'react-router-dom'
import { getToken } from '../lib/auth'

// Renders nothing protected, and so sends no requests, without a valid session.
export default function ProtectedRoute({ children }) {
  useLocation() // check again on every page change
  return getToken() ? children : <Navigate to="/login" replace />
}
