import { useParams, Navigate, useNavigate } from 'react-router-dom'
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

  const navigate = useNavigate()
  const [editMode, setEditMode] = useState(false)
  const [form, setForm] = useState({ name: '', role: '', email: '', department: '' })

  useEffect(() => {
    if (employee) setForm({ name: employee.name, role: employee.role, email: employee.email, department: employee.department })
  }, [employee])

  async function handleDelete() {
    if (!confirm('Delete this employee?')) return
    try {
      await api.deleteEmployee(id)
      navigate('/employees')
    } catch (err) {
      alert('Delete failed: ' + err.message)
    }
  }

  async function handleSave(e) {
    e.preventDefault()
    try {
      const updated = await api.updateEmployee(id, form)
      setEmployee(updated)
      setEditMode(false)
    } catch (err) {
      alert('Update failed: ' + err.message)
    }
  }

  return (
    <div className="page employee-detail-page">
      <h2>{employee.name} {isSelf && <small>(You)</small>}</h2>
      {!editMode ? (
        <>
          <p>Role: {employee.role}</p>
          <p>Email: {employee.email}</p>
          <p>Department: {employee.department}</p>
          {isAdmin && (
            <div className="admin-actions">
              <button onClick={() => setEditMode(true)}>Edit employee</button>
              <button onClick={handleDelete}>Delete employee</button>
            </div>
          )}
        </>
      ) : (
        <form onSubmit={handleSave} className="edit-employee-form">
          <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          <input value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
          <input value={form.department} onChange={e => setForm({ ...form, department: e.target.value })} />
          <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
            <option>Engineer</option>
            <option>Designer</option>
            <option>HR</option>
          </select>
          <button type="submit">Save</button>
          <button type="button" onClick={() => setEditMode(false)}>Cancel</button>
        </form>
      )}
    </div>
  )
}
