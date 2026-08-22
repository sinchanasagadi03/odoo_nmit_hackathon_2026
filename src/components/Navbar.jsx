import { Link, useNavigate } from 'react-router-dom'

export default function Navbar() {
  const navigate = useNavigate()
  const userJson = localStorage.getItem('user')
  const user = userJson ? JSON.parse(userJson) : null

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
            <Link to="/dashboard">Dashboard</Link>
            {user.role === 'admin' && <Link to="/employees">Employees</Link>}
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
