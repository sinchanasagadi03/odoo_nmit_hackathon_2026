import { useEffect, useState } from 'react'
import api from '../services/api'

export default function Dashboard() {
  const userJson = localStorage.getItem('user')
  const user = userJson ? JSON.parse(userJson) : null
  const [employeeCount, setEmployeeCount] = useState(null)

  useEffect(() => {
    let mounted = true
    if (user && user.role === 'admin') {
      api.listEmployees().then(data => { if (mounted) setEmployeeCount(data.length) })
    }
    return () => (mounted = false)
  }, [user])

  if (!user) return (
    <div className="page dashboard-page">
      <h2>Dashboard</h2>
      <p>Please login to view dashboard.</p>
    </div>
  )

  return (
    <div className="page dashboard-page">
      <h2>Dashboard</h2>
      {user.role === 'admin' ? (
        <>
          <p>Welcome back, {user.name} (Admin).</p>
          <p>Employees: {employeeCount ?? 'Loading...'}</p>
        </>
      ) : (
        <>
          <p>Welcome, {user.name}.</p>
          <p>Use the navigation to view your profile and requests.</p>
        </>
      )}
    </div>
  )
}
