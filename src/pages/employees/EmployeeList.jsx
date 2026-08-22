import { Link, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import api from '../../services/api'
import Modal from '../../components/Modal'

function NewEmployeeForm({ onCreate }) {
  const [name, setName] = useState('')
  const [role, setRole] = useState('Engineer')
  const [email, setEmail] = useState('')
  const [department, setDepartment] = useState('')

  const [errOpen, setErrOpen] = useState(false)
  const [errMsg, setErrMsg] = useState('')

  async function submit(e) {
    e.preventDefault()
    const payload = { name, role, email, department }
    try {
      const created = await api.createEmployee(payload)
      onCreate(created)
      setName('')
      setEmail('')
      setDepartment('')
    } catch (err) {
      setErrMsg('Create failed: ' + err.message)
      setErrOpen(true)
    }
  }

  return (
    <>
      <form onSubmit={submit} className="new-employee-form">
      <h3>Add employee</h3>
      <input placeholder="Name" value={name} onChange={e => setName(e.target.value)} />
      <input placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
      <input placeholder="Department" value={department} onChange={e => setDepartment(e.target.value)} />
      <select value={role} onChange={e => setRole(e.target.value)}>
        <option>Engineer</option>
        <option>Designer</option>
        <option>HR</option>
      </select>
      <button type="submit">Create</button>
      </form>
      <Modal open={errOpen} title="Error" onConfirm={() => setErrOpen(false)} confirmText="Close">
        {errMsg}
      </Modal>
    </>
  )
}

export default function EmployeeList() {
  const navigate = useNavigate()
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

  // fetch admin map for display
  const [adminMap, setAdminMap] = useState({})
  useEffect(()=>{
    let mounted = true
    api.listUsers('admin').then(list=>{
      if (!mounted) return
      const m = {}
      ;(list||[]).forEach(a=>{ m[a.id]=a.name })
      setAdminMap(m)
    }).catch(()=>{})
    return ()=> mounted=false
  }, [])

  if (loading) return <div className="page">Loading employees...</div>
  if (error) return <div className="page">Error: {error}</div>

  const userJson = localStorage.getItem('user')
  const user = userJson ? JSON.parse(userJson) : null

  return (
    <div className="page employees-page">
      <h2>Employees</h2>
      {user && user.role === 'admin' && (
        <NewEmployeeForm onCreate={e => setEmployees(prev => [e, ...prev])} />
      )}
      <ul>
        {employees
          .filter(e => {
            // if admin, show only employees assigned to this admin
            if (user && user.role === 'admin') return String(e.assignedAdmin) === String(user.id)
            return true
          })
          .map(e => (
          <li key={e.id}>
            <Link to={`/employees/${e.id}`}>{e.name} — {e.role} — ID: {Number(e.employeeId)} {e.country && <>— {e.city}, {e.country}</>}</Link>
            <div style={{fontSize:12,color:'#666'}}>Assigned admin: {e.assignedAdmin ? (adminMap[e.assignedAdmin] || e.assignedAdmin) : '—'}</div>
            {user && user.role === 'admin' && e.createdAt && ( (Date.now() - new Date(e.createdAt).getTime()) < 1000*60*60*24) && <span className="badge new">New</span>}
          </li>
        ))}
      </ul>
      
    </div>
  )
}
