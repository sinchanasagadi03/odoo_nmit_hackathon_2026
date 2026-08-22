import { useEffect, useState } from 'react'
import api from '../services/api'

export default function Attendance() {
  const userJson = localStorage.getItem('user')
  const user = userJson ? JSON.parse(userJson) : null
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)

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
    } catch (err) { console.error(err) }
  }

  return (
    <div className="page attendance-page">
      <h2>Attendance Management</h2>
      {user ? (
        <>
          <button onClick={markToday}>Mark Today Present</button>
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
