import { useParams, Navigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import api from '../../services/api'

export default function EmployeeDetail() {
  const { id } = useParams()
  const userJson = localStorage.getItem('user')
  if (!userJson) return <Navigate to="/login" replace />
  const user = JSON.parse(userJson)
  const isAdmin = user.role === 'admin'
  const isSelf = user.role === 'employee' && String(user.employeeId) === String(id)
  if (!isAdmin && !isSelf) return <Navigate to="/dashboard" replace />

  const [employee, setEmployee] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let mounted = true
    api.getEmployee(id)
      .then(data => { if (mounted) setEmployee(data) })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
    return () => (mounted = false)
  }, [id])

  if (loading) return <div className="page">Loading...</div>
  if (error) return <div className="page">Error: {error}</div>
  if (!employee) return <div className="page">Employee not found</div>

  return (
    <div className="page employee-detail-page">
      <h2>{employee.name} {isSelf && <small>(You)</small>}</n+      </h2>
      <p>Role: {employee.role}</p>
      <p>Email: {employee.email}</p>
      <p>Department: {employee.department}</p>
      {isAdmin && (
        <div className="admin-actions">
          <button>Edit employee</button>
          <button>Delete employee</button>
        </div>
      )}
    </div>
  )
}
