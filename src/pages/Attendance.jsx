import { useEffect, useState } from 'react'
import api from '../services/api'

export default function Attendance() {
  const userJson = localStorage.getItem('user')
  const user = userJson ? JSON.parse(userJson) : null
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [successMsg, setSuccessMsg] = useState('')

  useEffect(() => {
    let mounted = true
    const eid = user && user.employeeId ? user.employeeId : (user && user.id)
    api.listAttendance(eid).then(data => { if (mounted) setRecords(data) }).catch(()=>{}).finally(()=> mounted && setLoading(false))
    return () => (mounted = false)
  }, [user])

  async function markToday() {
    try {
      const payload = { employeeId: user.employeeId || user.id, date: new Date().toISOString().split('T')[0], status: 'present' }
      const created = await api.createAttendance(payload)
      setRecords(prev => [created, ...prev])
      setSuccessMsg('Marked present for today')
      setTimeout(()=>setSuccessMsg(''),3000)
    } catch (err) { console.error(err) }
  }

  return (
    <div className="page attendance-page">
      <div className="page-top"><h2>Attendance Management</h2></div>
      {successMsg && <div className="toast-success">{successMsg}</div>}
      {user ? (
        <>
          <button data-tooltip="Mark yourself present for today" onClick={markToday}>Mark Today Present</button>
          {loading ? <p>Loading...</p> : (
            <ul>
              {records.map(r => <li key={r.id}>{r.date} — {r.status}</li>)}
            </ul>
          )}
        </>
      ) : (
        <p>Please login to view attendance.</p>
      )}
    </div>
  )
}
