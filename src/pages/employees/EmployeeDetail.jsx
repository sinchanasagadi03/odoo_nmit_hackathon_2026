import { useParams } from 'react-router-dom'
import { useEffect, useState } from 'react'
import api from '../../services/api'

export default function EmployeeDetail() {
  const { id } = useParams()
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
      <h2>{employee.name}</h2>
      <p>Role: {employee.role}</p>
      <p>Email: {employee.email}</p>
      <p>Department: {employee.department}</p>
    </div>
  )
}
