import { useEffect, useState } from 'react'
import api from '../../services/api'

export default function NotificationsPage() {
  const userJson = localStorage.getItem('user')
  if (!userJson) return <div className="page">Login required</div>
  const user = JSON.parse(userJson)
  const [notes, setNotes] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(()=>{
    let mounted = true
    api.listNotifications(user.id).then(data=>{ if(mounted) setNotes(data) }).catch(()=>{}).finally(()=>setLoading(false))
    return ()=> mounted=false
  },[])

  async function markRead(nid) {
    await api.updateNotification(nid, { read: true })
    setNotes(notes.map(n=> n.id===nid ? {...n, read:true} : n))
  }

  if (loading) return <div className="page">Loading...</div>
  if (!notes.length) return <div className="page">No notifications</div>

  return (
    <div className="page notifications-page">
      <h2>Notifications</h2>
      <ul>
        {notes.map(n=> (
          <li key={n.id} style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <div>
              <div>{n.message}</div>
              <small>{new Date(n.createdAt).toLocaleString()}</small>
            </div>
            {!n.read && <button onClick={()=>markRead(n.id)}>Mark read</button>}
          </li>
        ))}
      </ul>
    </div>
  )
}
