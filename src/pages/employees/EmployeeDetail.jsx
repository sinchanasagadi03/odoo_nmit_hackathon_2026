import { useParams, Navigate, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import api from '../../services/api'
import Modal from '../../components/Modal'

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
  const [assignedAdminName, setAssignedAdminName] = useState('')

  useEffect(() => {
    let mounted = true
    api.getEmployee(id)
      .then(data => { if (mounted) setEmployee(data) })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
    return () => (mounted = false)
  }, [id])

  useEffect(()=>{
    let mounted = true
    async function loadAdmin() {
      if (!employee || !employee.assignedAdmin) return
      try {
        const adm = await api.getUser(employee.assignedAdmin)
        if (mounted) setAssignedAdminName(adm.name || String(employee.assignedAdmin))
      } catch (e) {
        if (mounted) setAssignedAdminName(String(employee.assignedAdmin))
      }
    }
    loadAdmin()
    return ()=> mounted=false
  }, [employee])

  if (loading) return <div className="page">Loading...</div>
  if (error) return <div className="page">Error: {error}</div>
  if (!employee) return <div className="page">Employee not found</div>

  const navigate = useNavigate()
  const [editMode, setEditMode] = useState(false)
  const [form, setForm] = useState({ name: '', role: '', email: '', department: '' })

  useEffect(() => {
    if (employee) setForm({ name: employee.name, role: employee.role, email: employee.email, department: employee.department })
  }, [employee])

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [errorOpen, setErrorOpen] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  function openDelete() { setConfirmOpen(true) }

  async function handleDelete() {
    setConfirmOpen(false)
    try {
      await api.deleteEmployee(id)
      navigate('/employees')
    } catch (err) {
      setErrorMsg('Delete failed: ' + err.message)
      setErrorOpen(true)
    }
  }

  async function handleSave(e) {
    e.preventDefault()
    try {
      const updated = await api.updateEmployee(id, form)
      setEmployee(updated)
      setEditMode(false)
    } catch (err) {
      setErrorMsg('Update failed: ' + err.message)
      setErrorOpen(true)
    }
  }

  return (
    <div className="page employee-detail-page">
      <h2>{employee.name} {isSelf && <small>(You)</small>}</h2>
      <p>Employee ID: {Number(employee.id)}</p>
      {!editMode ? (
        <>
          <p>Role: {employee.role}</p>
          <p>Email: {employee.email}</p>
          <p>Department: {employee.department}</p>
          <p>Location: {employee.location || ''} {employee.city ? (', ' + employee.city) : ''} {employee.country ? (', ' + employee.country) : ''}</p>
          <p>Assigned Admin: {employee.assignedAdmin ? assignedAdminName || employee.assignedAdmin : '—'}</p>
          {isAdmin && (
            <div className="admin-actions">
              <button onClick={() => setEditMode(true)}>Edit employee</button>
              <button onClick={openDelete}>Delete employee</button>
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
  
  return (
    <>
      {/* Render the UI above by returning inside component - keep modal elements here */}
      {/* Confirm modal */}
      <Modal open={confirmOpen} title="Confirm delete" onConfirm={handleDelete} onCancel={() => setConfirmOpen(false)} confirmText="Delete" cancelText="Cancel">
        Are you sure you want to delete this employee?
      </Modal>
      <Modal open={errorOpen} title="Error" onConfirm={() => setErrorOpen(false)} confirmText="Close">
        {errorMsg}
      </Modal>
    </>
  )
}
