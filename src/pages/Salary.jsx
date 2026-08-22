import { useEffect, useState } from 'react'
import api from '../services/api'

export default function Salary() {
  const userJson = localStorage.getItem('user')
  const user = userJson ? JSON.parse(userJson) : null
  const [salaries, setSalaries] = useState([])
  const [loading, setLoading] = useState(true)
  const [amount, setAmount] = useState('')
  const [month, setMonth] = useState('')
  const [year, setYear] = useState('')
  const [empId, setEmpId] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  useEffect(() => {
    let mounted = true
    const eid = user && user.role === 'admin' ? null : (user && (user.employeeId || user.id))
    api.listSalaries(eid).then(data => { if (mounted) setSalaries(data) }).catch(()=>{}).finally(()=> mounted && setLoading(false))
    return () => (mounted = false)
  }, [user])

  async function addSalary(e) {
    e.preventDefault()
    try {
      const payload = { employeeId: empId, amount, month, year }
      const created = await api.createSalary(payload)
      setSalaries(prev => [created, ...prev])
      setAmount(''); setMonth(''); setYear(''); setEmpId('')
      setSuccessMsg('Salary added')
      setTimeout(()=>setSuccessMsg(''),3000)
    } catch (err) { console.error(err) }
  }

  return (
    <div className="page salary-page">
      <div className="page-top"><h2>Salary Management</h2></div>
      {successMsg && <div className="toast-success">{successMsg}</div>}
      {user ? (
        <>
          {user.role === 'admin' && (
            <form onSubmit={addSalary} style={{display:'flex',gap:8,flexWrap:'wrap',marginBottom:12}}>
              <input placeholder="Employee ID" value={empId} onChange={e=>setEmpId(e.target.value)} />
              <input placeholder="Amount" value={amount} onChange={e=>setAmount(e.target.value)} />
              <input placeholder="Month" value={month} onChange={e=>setMonth(e.target.value)} />
              <input placeholder="Year" value={year} onChange={e=>setYear(e.target.value)} />
              <button type="submit" data-tooltip="Quick add salary">Add Salary</button>
            </form>
          )}
          {loading ? <p>Loading...</p> : (
            <ul>
              {salaries.map(s => <li key={s.id}>{s.employeeId} — {s.month}/{s.year} — {s.amount}</li>)}
            </ul>
          )}
        </>
      ) : (
        <p>Please login to view salaries.</p>
      )}
    </div>
  )
}
