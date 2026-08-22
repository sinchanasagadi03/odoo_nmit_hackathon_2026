import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../services/api'

export default function Register() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('employee')
  const [adminCode, setAdminCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const navigate = useNavigate()

  const ADMIN_CODE = import.meta.env.VITE_ADMIN_CODE || '20260822'

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      if (role === 'admin' && adminCode !== ADMIN_CODE) {
        setError('Invalid admin code')
        setLoading(false)
        return
      }
      const res = await api.authRegister({ name, email, password, role })
      const { user, token } = res
      localStorage.setItem('user', JSON.stringify(user))
      localStorage.setItem('token', token)
      navigate('/dashboard')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page register-page">
      <h2>Register</h2>
      <form onSubmit={handleSubmit}>
        <label>
          Name
          <input value={name} onChange={e => setName(e.target.value)} />
        </label>
        <label>
          Email
          <input value={email} onChange={e => setEmail(e.target.value)} />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={e => setPassword(e.target.value)} />
        </label>
        <label>
          Role
          <select value={role} onChange={e => setRole(e.target.value)}>
            <option value="employee">Employee</option>
            <option value="admin">Admin</option>
          </select>
        </label>
        {role === 'admin' && (
          <label>
            Admin Code
            <input value={adminCode} onChange={e => setAdminCode(e.target.value)} />
          </label>
        )}
        <button type="submit" disabled={loading}>{loading ? 'Creating…' : 'Create account'}</button>
        {error && <div className="form-error">{error}</div>}
      </form>
      <div className="note">Admin signup requires a secret code. Set VITE_ADMIN_CODE in your environment to change it.</div>
    </div>
  )
}
