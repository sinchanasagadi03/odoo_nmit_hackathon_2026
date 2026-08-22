import { useEffect, useState } from 'react'
import api from '../services/api'
import Modal from '../components/Modal'

export default function Dashboard() {
  const userJson = localStorage.getItem('user')
  const user = userJson ? JSON.parse(userJson) : null
  const [employeeCount, setEmployeeCount] = useState(null)
  const [employeesLoading, setEmployeesLoading] = useState(false)
  const [employeesError, setEmployeesError] = useState(null)

  const [pendingLeaves, setPendingLeaves] = useState(0)
  const [leavesLoading, setLeavesLoading] = useState(false)
  const [leavesError, setLeavesError] = useState(null)
  const [pendingList, setPendingList] = useState([])

  const [salaryCount, setSalaryCount] = useState(0)
  const [salaryLoading, setSalaryLoading] = useState(false)
  const [salaryError, setSalaryError] = useState(null)

  const [recentAttendance, setRecentAttendance] = useState([])
  const [attendanceLoading, setAttendanceLoading] = useState(false)
  const [attendanceError, setAttendanceError] = useState(null)

  const [approveModalOpen, setApproveModalOpen] = useState(false)
  const [toApprove, setToApprove] = useState(null)

  const [quickSalary, setQuickSalary] = useState({ employeeId: '', amount: '' })
  const [successMsg, setSuccessMsg] = useState('')

  async function loadAll() {
    if (!user || user.role !== 'admin') return
    setEmployeesLoading(true); setLeavesLoading(true); setSalaryLoading(true); setAttendanceLoading(true)
    setEmployeesError(null); setLeavesError(null); setSalaryError(null); setAttendanceError(null)
    try {
      const emps = await api.listEmployees()
      setEmployeeCount(emps.length)
    } catch (err) { setEmployeesError(err.message) }
    try {
      const leaves = await api.listLeaves()
      setPendingList(leaves || [])
      setPendingLeaves((leaves || []).filter(l => l.status === 'pending').length)
    } catch (err) { setLeavesError(err.message) }
    try {
      const sals = await api.listSalaries()
      setSalaryCount((sals || []).length)
    } catch (err) { setSalaryError(err.message) }
    try {
      const att = await api.listAttendance()
      setRecentAttendance((att || []).slice(0, 20))
    } catch (err) { setAttendanceError(err.message) }
    setEmployeesLoading(false); setLeavesLoading(false); setSalaryLoading(false); setAttendanceLoading(false)
  }

  useEffect(() => { loadAll() }, [user])

  function aggregateDates(records, days = 7) {
    const counts = {}
    for (let i = 0; i < days; i++) {
      const d = new Date(); d.setDate(d.getDate() - (days - 1 - i))
      const key = d.toISOString().split('T')[0]
      counts[key] = 0
    }
    (records || []).forEach(r => { if (r && r.date) counts[r.date] = (counts[r.date] || 0) + 1 })
    return Object.keys(counts).map(k => ({ date: k, count: counts[k] }))
  }

  async function approveNext() {
    const next = (pendingList || []).find(l => l.status === 'pending')
    if (!next) return
    setToApprove(next)
    setApproveModalOpen(true)
  }

  async function doApprove() {
    if (!toApprove) return
    try {
      const updated = await api.updateLeave(toApprove.id, { status: 'approved' })
      setPendingList(prev => prev.map(p => p.id === updated.id ? updated : p))
      setPendingLeaves(prev => Math.max(0, prev - 1))
      setSuccessMsg('Leave approved')
      setTimeout(()=>setSuccessMsg(''),3000)
    } catch (err) { console.error(err) }
    setApproveModalOpen(false)
    setToApprove(null)
  }

  async function quickAddSalary(e) {
    e.preventDefault()
    try {
      await api.createSalary({ employeeId: quickSalary.employeeId, amount: quickSalary.amount, month: new Date().getMonth()+1, year: new Date().getFullYear() })
      setQuickSalary({ employeeId: '', amount: '' })
      await loadAll()
      setSuccessMsg('Salary added')
      setTimeout(()=>setSuccessMsg(''),3000)
    } catch (err) { console.error(err) }
  }

  function sparklineSVG(data) {
    if (!data || data.length === 0) return null
    const w = 120, h = 34, pad = 4
    const max = Math.max(...data.map(d=>d.count),1)
    const points = data.map((d,i) => `${Math.round(pad + (i*(w-2*pad)/(data.length-1)))} ${Math.round(h - pad - (d.count/max*(h-2*pad)))}`)
    return (<svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} xmlns="http://www.w3.org/2000/svg"><polyline fill="none" stroke="rgba(124,58,237,0.9)" strokeWidth="2" points={points.join(' ')} strokeLinecap="round" strokeLinejoin="round"/></svg>)
  }

  if (!user) return (
    <div className="page dashboard-page">
      <h2>Dashboard</h2>
      <p>Please login to view dashboard.</p>
    </div>
  )

  return (
    <div className="page dashboard-page">
      <h2>Dashboard</h2>
      {user.role === 'admin' ? (
        <>
          <p>Welcome back, {user.name} (Admin).</p>
          {successMsg && <div className="toast-success">{successMsg}</div>}
          <div className="dashboard-cards">
            <a className="card" href="/employees">
              <div className="card-title">Employees</div>
              <div className="card-value">{employeesLoading ? 'Loading...' : (employeesError ? 'Error' : (employeeCount ?? '...'))}</div>
              {employeesError && <div className="card-error">{employeesError}</div>}
            </a>

            <div className="card">
              <div className="card-title">Pending Leaves</div>
              <div className="card-value">{leavesLoading ? 'Loading...' : (leavesError ? 'Error' : pendingLeaves)}</div>
              {leavesError && <div className="card-error">{leavesError}</div>}
              <div style={{marginTop:8}}>
                <button onClick={approveNext} disabled={leavesLoading || pendingLeaves===0}>Approve Next</button>
                <a style={{marginLeft:8}} href="/leave">Open</a>
              </div>
            </div>

            <div className="card">
              <div className="card-title">Salary Records</div>
              <div className="card-value">{salaryLoading ? 'Loading...' : (salaryError ? 'Error' : salaryCount)}</div>
              {salaryError && <div className="card-error">{salaryError}</div>}
              <form onSubmit={quickAddSalary} style={{marginTop:8,display:'flex',gap:6}}>
                <input placeholder="Emp ID" value={quickSalary.employeeId} onChange={e=>setQuickSalary(s=>({...s,employeeId:e.target.value}))} style={{width:80}} />
                <input placeholder="Amount" value={quickSalary.amount} onChange={e=>setQuickSalary(s=>({...s,amount:e.target.value}))} style={{width:80}} />
                <button type="submit">Add</button>
              </form>
            </div>

            <div className="card">
              <div className="card-title">Recent Attendance</div>
              <div className="card-value small-list">
                {attendanceLoading ? 'Loading...' : (attendanceError ? 'Error' : sparklineSVG(aggregateDates(recentAttendance,7)))}
              </div>
              <div style={{marginTop:8}}>
                <a href="/attendance">Open</a>
              </div>
            </div>
          </div>

          <Modal open={approveModalOpen} title="Approve Leave" onConfirm={doApprove} onCancel={() => setApproveModalOpen(false)} confirmText="Approve">
            {toApprove ? (<div>Approve leave for employee {toApprove.employeeId} from {toApprove.from} to {toApprove.to}?</div>) : 'No selection'}
          </Modal>

        </>
      ) : (
        <>
          <p>Welcome, {user.name}.</p>
          <p>Use the navigation to view your profile and requests.</p>
        </>
      )}
    </div>
  )
}
