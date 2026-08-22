import { Navigate } from 'react-router-dom'

export default function ProtectedRoute({ children, roles }) {
  const userJson = localStorage.getItem('user')
  if (!userJson) return <Navigate to="/login" replace />
  const user = JSON.parse(userJson)
  if (roles && roles.length > 0 && !roles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />
  }
  return children
}
