import { Link, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import api from '../services/api'

export default function Navbar() {
  const navigate = useNavigate()
  const userJson = localStorage.getItem('user')
  const user = userJson ? JSON.parse(userJson) : null
  const [notifCount, setNotifCount] = useState(0)
  const [toastMsg, setToastMsg] = useState('')

  useEffect(()=>{
    let mounted = true
    if (user && user.role === 'admin') {
      async function load() {
        try {
          const data = await api.listNotifications(user.id)
          if (!mounted) return
          const unread = (data||[]).filter(n=>!n.read)
          setNotifCount(unread.length)
          // show toast for latest unread if not shown before
          if (unread.length) {
            const lastId = Math.max(...unread.map(n=>Number(n.id)))
            const prev = Number(localStorage.getItem('lastNotifiedId') || 0)
            if (lastId > prev) {
              const latest = unread.find(n=>Number(n.id)===lastId)
              if (latest) {
                setToastMsg(latest.message)
                localStorage.setItem('lastNotifiedId', String(lastId))
                setTimeout(()=>setToastMsg(''), 5000)
              }
            }
          }
        } catch (e) {}
      }
      load()
      const iv = setInterval(load, 15000)
      return ()=>{ mounted=false; clearInterval(iv) }
    }
    return ()=> mounted=false
  }, [user])

  function handleLogout() {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    navigate('/login')
  }

  return (
    <nav className="app-navbar">
      <div className="nav-left">
        <Link to="/dashboard" className="brand">
          <img src="/logo.svg" alt="HRMS" style={{height:28,marginRight:10}} />
          HRMS
        </Link>
      </div>
      <div className="nav-right">
        {user ? (
          <>
            <span className="nav-user">{user.name} ({user.role})</span>
            {user.role === 'admin' && <Link to="/admin/notifications">🔔{notifCount>0 && <strong style={{marginLeft:6}}>{notifCount}</strong>}</Link>}
            <Link to="/dashboard">Dashboard</Link>
            {user.role === 'admin' && <Link to="/employees">Employees</Link>}
            {user.role === 'admin' && <Link to="/admin/settings">Settings</Link>}
            {toastMsg && <div className="toast-success" style={{marginLeft:12}}>{toastMsg}</div>}
            {user.role === 'employee' && user.employeeId && (
              <Link to={`/employees/${user.employeeId}`}>My Profile</Link>
            )}
            <Link to="/attendance">Attendance</Link>
            <Link to="/leave">Leave</Link>
            {user.role === 'admin' && <Link to="/salary">Salary</Link>}
            <button onClick={handleLogout}>Logout</button>
          </>
        ) : (
          <>
            <Link to="/login" className="auth-link login">Login</Link>
            <Link to="/register" className="auth-link register">Register</Link>
          </>
        )}
      </div>
    </nav>
  )
}
