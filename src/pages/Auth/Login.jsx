import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../services/api'
import Modal from '../../components/Modal'

export default function Login() {
  const [email, setEmail] = useState('')
  const [employeeId, setEmployeeId] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [forgotOpen, setForgotOpen] = useState(false)
  const [resetToken, setResetToken] = useState('')
  const [resetPassword, setResetPassword] = useState('')
  const [msg, setMsg] = useState('')
  const navigate = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const payload = employeeId ? { employeeId, password } : { email, password }
      const res = await api.authLogin(payload)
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

  async function sendReset() {
    setMsg('')
    try {
      const res = await api.authForgot(email)
      setResetToken(res.token || '')
      setMsg('Reset token generated (dev).')
    } catch (err) {
      setMsg(err.message || 'Error')
    }
  }

  async function doReset() {
    setMsg('')
    try {
      await api.authReset(email, resetToken, resetPassword)
      setMsg('Password updated. You can now sign in.')
      setForgotOpen(false)
    } catch (err) {
      setMsg(err.message || 'Error')
    }
  }

  return (
    <div className="page login-page">
      <h2>Login</h2>
      <form onSubmit={handleSubmit}>
        <label>
          Email (or leave blank to use Employee ID)
          <input value={email} onChange={e => setEmail(e.target.value)} />
        </label>
        <label>
          Employee ID
          <input value={employeeId} onChange={e => setEmployeeId(e.target.value)} placeholder="e.g. 1023" />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={e => setPassword(e.target.value)} />
        </label>
        <div style={{display:'flex',gap:8,alignItems:'center'}}>
          <button type="submit" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button>
          <button type="button" className="link-button" onClick={() => setForgotOpen(true)}>Forgot password?</button>
        </div>
        {error && <div className="form-error">{error}</div>}
        {msg && <div className="form-info">{msg}</div>}
      </form>

      <Modal open={forgotOpen} title="Forgot password" onCancel={() => setForgotOpen(false)} onConfirm={doReset} confirmText="Reset">
        <div style={{display:'flex',flexDirection:'column',gap:8}}>
          <div>Enter your account email and click "Send token". In this dev server the token is returned directly.</div>
          <input placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} />
          <div style={{display:'flex',gap:8}}>
            <button type="button" onClick={sendReset}>Send token</button>
            <input placeholder="Token" value={resetToken} onChange={e=>setResetToken(e.target.value)} />
          </div>
          <input placeholder="New password" type="password" value={resetPassword} onChange={e=>setResetPassword(e.target.value)} />
          {msg && <div className="form-info">{msg}</div>}
        </div>
      </Modal>
    </div>
  )
}
