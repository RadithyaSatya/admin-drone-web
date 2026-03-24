import { Navigate, Outlet } from 'react-router-dom'
import { getAuthToken } from '../lib/api'

export default function PublicOnlyRoute() {
  const token = getAuthToken()

  if (token) {
    return <Navigate to="/dashboard" replace />
  }

  return <Outlet />
}
