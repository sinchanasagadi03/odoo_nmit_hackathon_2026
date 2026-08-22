import { useEffect, useState } from 'react'
import api from '../services/api'

export default function Dashboard() {
  const userJson = localStorage.getItem('user')
  const user = userJson ? JSON.parse(userJson) : null
  const [employeeCount, setEmployeeCount] = useState(null)
  const [pendingLeaves, setPendingLeaves] = useState(0)
  const [salaryCount, setSalaryCount] = useState(0)
  const [recentAttendance, setRecentAttendance] = useState([])

  useEffect(() => {
    let mounted = true
    if (user && user.role === 'admin') {
      api.listEmployees().then(data => { if (mounted) setEmployeeCount(data.length) })
      // fetch pending leaves and salary count and recent attendance
      api.listLeaves().then(data => { if (mounted) setPendingLeaves((data || []).filter(l => l.status === 'pending').length) }).catch(()=>{})
      api.listSalaries().then(data => { if (mounted) setSalaryCount((data || []).length) }).catch(()=>{})
      api.listAttendance().then(data => { if (mounted) setRecentAttendance((data || []).slice(0,5)) }).catch(()=>{})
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
          <div className="dashboard-cards">
            <a className="card" href="/employees">
              <div className="card-title">Employees</div>
              <div className="card-value">{employeeCount ?? '...'}</div>
            </a>
            <a className="card" href="/leave">
              <div className="card-title">Pending Leaves</div>
              <div className="card-value">{pendingLeaves}</div>
            </a>
            <a className="card" href="/salary">
              <div className="card-title">Salary Records</div>
              <div className="card-value">{salaryCount}</div>
            </a>
            <a className="card" href="/attendance">
              <div className="card-title">Recent Attendance</div>
              <div className="card-value small-list">
                {recentAttendance.length ? recentAttendance.map(r => <div key={r.id}>{r.employeeId}: {r.date}</div>) : '—'}
              </div>
            </a>
          </div>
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
