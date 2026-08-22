import { useEffect, useState } from 'react'
import api from '../services/api'

export default function Leave() {
  const userJson = localStorage.getItem('user')
  const user = userJson ? JSON.parse(userJson) : null
  const [leaves, setLeaves] = useState([])
  const [loading, setLoading] = useState(true)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [reason, setReason] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  useEffect(() => {
    let mounted = true
    const eid = user && user.role === 'admin' ? null : (user && (user.employeeId || user.id))
    api.listLeaves(eid).then(data => { if (mounted) setLeaves(data) }).catch(()=>{}).finally(()=> mounted && setLoading(false))
    return () => (mounted = false)
  }, [user])

  async function requestLeave(e) {
    e.preventDefault()
    try {
      const payload = { employeeId: user.employeeId || user.id, from, to, reason }
      const created = await api.createLeave(payload)
      setLeaves(prev => [created, ...prev])
      setFrom(''); setTo(''); setReason('')
      setSuccessMsg('Leave requested')
      setTimeout(()=>setSuccessMsg(''),3000)
    } catch (err) { console.error(err) }
  }

  async function reviewLeave(id, action) {
    try {
      const updated = await api.updateLeave(id, { status: action })
      setLeaves(prev => prev.map(l => l.id === updated.id ? updated : l))
      setSuccessMsg(`Leave ${action}`)
      setTimeout(()=>setSuccessMsg(''),3000)
    } catch (err) { console.error(err) }
  }

  return (
    <div className="page leave-page">
      <div className="page-top"><h2>Leave Management</h2></div>
      {successMsg && <div className="toast-success">{successMsg}</div>}
      {user ? (
        <>
          <form onSubmit={requestLeave} style={{display:'flex',gap:8,flexWrap:'wrap',marginBottom:12}}>
            <input placeholder="From" value={from} onChange={e=>setFrom(e.target.value)} />
            <input placeholder="To" value={to} onChange={e=>setTo(e.target.value)} />
            <input placeholder="Reason" value={reason} onChange={e=>setReason(e.target.value)} />
            <button type="submit" data-tooltip="Request leave for yourself">Request Leave</button>
          </form>
          {loading ? <p>Loading...</p> : (
            <ul>
              {leaves.map(l => (
                <li key={l.id}>{l.employeeId} — {l.from} to {l.to} — {l.status}
                  {user.role === 'admin' && (
                    <span style={{marginLeft:8}}>
                      <button onClick={()=>reviewLeave(l.id,'approved')} data-tooltip="Approve this request">Approve</button>
                      <button onClick={()=>reviewLeave(l.id,'denied')} data-tooltip="Deny this request">Deny</button>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <p>Please login to manage leaves.</p>
      )}
    </div>
  )
}
