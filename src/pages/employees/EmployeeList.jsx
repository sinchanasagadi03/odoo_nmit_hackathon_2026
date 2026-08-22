import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import api from '../../services/api'

export default function EmployeeList() {
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let mounted = true
    api.listEmployees()
      .then(data => {
        if (mounted) setEmployees(data)
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
    return () => (mounted = false)
  }, [])

  if (loading) return <div className="page">Loading employees...</div>
  if (error) return <div className="page">Error: {error}</div>

  return (
    <div className="page employees-page">
      <h2>Employees</h2>
      <ul>
        {employees.map(e => (
          <li key={e.id}>
            <Link to={`/employees/${e.id}`}>{e.name} — {e.role}</Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
