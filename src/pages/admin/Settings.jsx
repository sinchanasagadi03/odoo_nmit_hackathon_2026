import { useState, useEffect } from 'react'
import api from '../../services/api'

export default function AdminSettings() {
  const userJson = localStorage.getItem('user')
  if (!userJson) return <div className="page">Login required</div>
  const user = JSON.parse(userJson)
  const [form, setForm] = useState({ assignedCountry: user.assignedCountry || '', assignedCity: user.assignedCity || '', assignedLocation: user.assignedLocation || '' })
  const [msg, setMsg] = useState('')

  async function save(e) {
    e.preventDefault()
    try {
      const res = await api.updateUser(user.id, form)
      localStorage.setItem('user', JSON.stringify(res))
      setMsg('Saved')
    } catch (err) {
      setMsg(err.message || 'Error')
    }
  }

  return (
    <div className="page admin-settings-page">
      <h2>Admin settings</h2>
      <form onSubmit={save} style={{display:'flex',flexDirection:'column',gap:8,maxWidth:420}}>
        <label>Country<input value={form.assignedCountry} onChange={e=>setForm({...form,assignedCountry:e.target.value})} /></label>
        <label>City<input value={form.assignedCity} onChange={e=>setForm({...form,assignedCity:e.target.value})} /></label>
        <label>Location<input value={form.assignedLocation} onChange={e=>setForm({...form,assignedLocation:e.target.value})} /></label>
        <button type="submit">Save</button>
        {msg && <div className="form-info">{msg}</div>}
      </form>
    </div>
  )
}
