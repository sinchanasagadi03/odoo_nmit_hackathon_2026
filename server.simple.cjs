const http = require('http')
const fs = require('fs')
const path = require('path')

const DB_PATH = path.join(__dirname, 'db.json')
function loadDb() { return JSON.parse(fs.readFileSync(DB_PATH, 'utf8')) }
function saveDb(db) { fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2)) }

function sendJSON(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' })
  res.end(JSON.stringify(data))
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = ''
    req.on('data', chunk => body += chunk)
    req.on('end', () => {
      try { resolve(body ? JSON.parse(body) : {}) } catch (e) { reject(e) }
    })
    req.on('error', reject)
  })
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`)
  const parts = url.pathname.split('/').filter(Boolean)
  // CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' })
    return res.end()
  }

  try {
    const db = loadDb()
    function nextId(arr) {
      arr = arr || []
      let max = 0
      for (const it of arr) {
        const n = parseInt(it && it.id)
        if (!isNaN(n) && n > max) max = n
      }
      return max + 1
    }
    // simple auth helper: expects header 'Authorization: Bearer user-<id>'
    function getUserFromReq() {
      const auth = (req.headers['authorization'] || '')
      const parts = auth.split(' ')
      if (parts.length < 2) return null
      const token = parts[1]
      const seg = token.split('-')
      const uid = parseInt(seg[1])
      return (db.users || []).find(u => u.id === uid) || null
    }
    const authUser = getUserFromReq()

    // Auth login
    if (req.method === 'POST' && url.pathname === '/auth/login') {
      const body = await parseBody(req)
      const { email, password, employeeId } = body
      if ((!email && !employeeId) || !password) return sendJSON(res, 400, { error: 'Email/EmployeeId and password required' })
      let user = null
      if (employeeId) {
        user = (db.users || []).find(u => String(u.employeeId) === String(employeeId) && u.password === password)
      } else {
        user = (db.users || []).find(u => u.email === email && u.password === password)
      }
      if (!user) return sendJSON(res, 401, { error: 'Invalid credentials' })
      return sendJSON(res, 200, { user, token: `user-${user.id}` })
    }

    // Auth register
    if (req.method === 'POST' && url.pathname === '/auth/register') {
      const body = await parseBody(req)
      const { name, email, password, role, employeeId, country, city, location } = body
      if (!name || !email || !password) return sendJSON(res, 400, { error: 'Missing fields' })
      db.users = db.users || []
      if (db.users.find(u => u.email === email)) return sendJSON(res, 409, { error: 'User exists' })
      const id = nextId(db.users)
      const newUser = { id, name, email, password, role: role || 'employee', createdAt: new Date().toISOString() }
      // For employee role, generate a permanent 4-digit employeeId if not provided
      if ((role || 'employee') === 'employee') {
        db.employees = db.employees || []
        db.users = db.users || []
        // generate unique 4-digit id
        function gen4() { return String(Math.floor(1000 + Math.random() * 9000)) }
        let attempt = 0
        let eid = employeeId ? String(employeeId) : gen4()
        while ((db.users.find(u => String(u.employeeId) === String(eid)) || db.employees.find(e => String(e.id) === String(eid))) && attempt < 100) {
          eid = gen4(); attempt++
        }
        newUser.employeeId = Number(eid)
        // find admin by matching location: exact (country+city+location) -> city -> country -> fallback
        const admins = (db.users || []).filter(u => u.role === 'admin')
        function findAdmin() {
          if (!admins || admins.length === 0) return null
          // exact match if admin has assignedCountry/assignedCity/assignedLocation
          for (const a of admins) {
            if (a.assignedCountry && a.assignedCity && a.assignedLocation && String(a.assignedCountry) === String(country) && String(a.assignedCity) === String(city) && String(a.assignedLocation) === String(location)) return a
          }
          // match by city
          for (const a of admins) if (a.assignedCity && String(a.assignedCity) === String(city)) return a
          // match by country
          for (const a of admins) if (a.assignedCountry && String(a.assignedCountry) === String(country)) return a
          return admins[0]
        }
        const assignedAdmin = findAdmin()
        if (assignedAdmin) newUser.assignedAdmin = assignedAdmin.id
        // create notification for assigned admin
        if (newUser.assignedAdmin) {
          db.notifications = db.notifications || []
          const nid = nextId(db.notifications)
          db.notifications.push({ id: nid, adminId: newUser.assignedAdmin, employeeId: newUser.employeeId, message: `New employee ${newUser.name} assigned to you`, read: false, createdAt: newUser.createdAt })
        }
        // also create an employee record for this user
        const empRec = { id: Number(newUser.employeeId), name: newUser.name, email: newUser.email, role: newUser.role, country: country || '', city: city || '', location: location || '', assignedAdmin: newUser.assignedAdmin || null, createdAt: newUser.createdAt }
        db.employees.push(empRec)
      } else {
        if (employeeId) newUser.employeeId = Number(employeeId)
      }
      db.users.push(newUser)
      saveDb(db)
      return sendJSON(res, 201, { user: newUser, token: `user-${newUser.id}` })
    }

    // Auth forgot password - generate reset token and return it (mock)
    if (req.method === 'POST' && url.pathname === '/auth/forgot') {
      const body = await parseBody(req)
      const { email } = body
      if (!email) return sendJSON(res, 400, { error: 'Email required' })
      const user = (db.users || []).find(u => u.email === email)
      if (!user) return sendJSON(res, 404, { error: 'User not found' })
      db.resetTokens = db.resetTokens || []
      const token = `reset-${user.id}-${Date.now()}`
      const expiresAt = Date.now() + 1000 * 60 * 60 // 1 hour
      db.resetTokens.push({ token, userId: user.id, expiresAt })
      saveDb(db)
      // In real app we'd email the token; here we return it so frontend can proceed in dev
      return sendJSON(res, 200, { message: 'Reset token generated', token })
    }

    // Auth reset password
    if (req.method === 'POST' && url.pathname === '/auth/reset') {
      const body = await parseBody(req)
      const { email, token, password } = body
      if (!email || !token || !password) return sendJSON(res, 400, { error: 'Missing fields' })
      db.resetTokens = db.resetTokens || []
      const rec = db.resetTokens.find(r => r.token === token)
      if (!rec || rec.expiresAt < Date.now()) return sendJSON(res, 400, { error: 'Invalid or expired token' })
      const user = (db.users || []).find(u => u.id === rec.userId && u.email === email)
      if (!user) return sendJSON(res, 404, { error: 'User not found' })
      user.password = password
      // remove used token
      db.resetTokens = db.resetTokens.filter(r => r.token !== token)
      saveDb(db)
      return sendJSON(res, 200, { message: 'Password updated' })
    }

    // Employees collection
    if (parts[0] === 'employees') {
      const id = parts[1]
      if (req.method === 'GET' && !id) return sendJSON(res, 200, db.employees || [])
      if (req.method === 'GET' && id) {
        const emp = (db.employees || []).find(e => String(e.id) === id)
        if (!emp) return sendJSON(res, 404, { error: 'Not found' })
        return sendJSON(res, 200, emp)
      }
      if (req.method === 'POST' && !id) {
        const body = await parseBody(req)
        db.employees = db.employees || []
        const nid = nextId(db.employees)
        const created = { id: nid, ...body }
        db.employees.push(created)
        saveDb(db)
        return sendJSON(res, 201, created)
      }
      if ((req.method === 'PATCH' || req.method === 'PUT') && id) {
        const body = await parseBody(req)
        const idx = (db.employees || []).findIndex(e => String(e.id) === id)
        if (idx === -1) return sendJSON(res, 404, { error: 'Not found' })
        db.employees[idx] = { ...db.employees[idx], ...body }
        saveDb(db)
        return sendJSON(res, 200, db.employees[idx])
      }
      if (req.method === 'DELETE' && id) {
        const idx = (db.employees || []).findIndex(e => String(e.id) === id)
        if (idx === -1) return sendJSON(res, 404, { error: 'Not found' })
        const removed = db.employees.splice(idx, 1)[0]
        saveDb(db)
        return sendJSON(res, 200, removed)
      }
    }

    // Users collection (basic)
    if (parts[0] === 'users') {
      const uid = parts[1]
      if (req.method === 'GET' && !uid) {
        // optional ?role=admin
        const roleQ = url.searchParams.get('role')
        const out = roleQ ? (db.users || []).filter(u => u.role === roleQ) : (db.users || [])
        // strip passwords
        return sendJSON(res, 200, out.map(u => { const { password, ...rest } = u; return rest }))
      }
      if (req.method === 'GET' && uid) {
        const user = (db.users || []).find(u => String(u.id) === String(uid))
        if (!user) return sendJSON(res, 404, { error: 'Not found' })
        const { password, ...rest } = user
        return sendJSON(res, 200, rest)
      }
      if ((req.method === 'PATCH' || req.method === 'PUT') && uid) {
        if (!authUser) return sendJSON(res, 401, { error: 'Unauthorized' })
        // only allow updating own profile or admin privileges
        if (String(authUser.id) !== String(uid) && authUser.role !== 'admin') return sendJSON(res, 403, { error: 'Forbidden' })
        const body = await parseBody(req)
        db.users = db.users || []
        const idx = db.users.findIndex(u => String(u.id) === String(uid))
        if (idx === -1) return sendJSON(res, 404, { error: 'Not found' })
        db.users[idx] = { ...db.users[idx], ...body }
        saveDb(db)
        const { password, ...rest } = db.users[idx]
        return sendJSON(res, 200, rest)
      }
    }

    // Notifications
    if (parts[0] === 'notifications') {
      const nid = parts[1]
      if (req.method === 'GET') {
        db.notifications = db.notifications || []
        const adminQ = url.searchParams.get('adminId')
        if (adminQ) return sendJSON(res, 200, db.notifications.filter(n => String(n.adminId) === String(adminQ)))
        return sendJSON(res, 200, db.notifications)
      }
      if ((req.method === 'PATCH' || req.method === 'PUT') && nid) {
        if (!authUser) return sendJSON(res, 401, { error: 'Unauthorized' })
        db.notifications = db.notifications || []
        const idx = db.notifications.findIndex(n => String(n.id) === String(nid))
        if (idx === -1) return sendJSON(res, 404, { error: 'Not found' })
        db.notifications[idx] = { ...db.notifications[idx], ...await parseBody(req) }
        saveDb(db)
        return sendJSON(res, 200, db.notifications[idx])
      }
    }

    // Attendance endpoints
    if (parts[0] === 'attendance') {
      // POST /attendance  { employeeId, date, status }
      if (req.method === 'POST') {
        if (!authUser) return sendJSON(res, 401, { error: 'Unauthorized' })
        const body = await parseBody(req)
        db.attendance = db.attendance || []
        const nid = nextId(db.attendance)
        const record = { id: nid, employeeId: body.employeeId, date: body.date || new Date().toISOString().split('T')[0], status: body.status || 'present', createdBy: authUser.id }
        // allow employee to create own or admin to create for anyone
        if (authUser.role !== 'admin' && String(authUser.employeeId) !== String(body.employeeId) && String(authUser.id) !== String(body.employeeId)) {
          return sendJSON(res, 403, { error: 'Forbidden' })
        }
        db.attendance.push(record)
        saveDb(db)
        return sendJSON(res, 201, record)
      }

      // GET /attendance or /attendance?employeeId=123
      if (req.method === 'GET') {
        db.attendance = db.attendance || []
        const empQ = url.searchParams.get('employeeId')
        if (empQ) {
          // allow employee to see own or admin to see any
          if (!authUser) return sendJSON(res, 401, { error: 'Unauthorized' })
          if (authUser.role !== 'admin' && String(authUser.employeeId) !== String(empQ) && String(authUser.id) !== String(empQ)) return sendJSON(res, 403, { error: 'Forbidden' })
          return sendJSON(res, 200, db.attendance.filter(a => String(a.employeeId) === String(empQ)))
        }
        // admin only full list
        if (!authUser || authUser.role !== 'admin') return sendJSON(res, 403, { error: 'Forbidden' })
        return sendJSON(res, 200, db.attendance)
      }
    }

    // Leave requests
    if (parts[0] === 'leaves') {
      // POST /leaves { employeeId, from, to, reason }
      if (req.method === 'POST') {
        if (!authUser) return sendJSON(res, 401, { error: 'Unauthorized' })
        const body = await parseBody(req)
        db.leaves = db.leaves || []
        const nid = nextId(db.leaves)
        const rec = { id: nid, employeeId: body.employeeId, from: body.from, to: body.to, reason: body.reason || '', status: 'pending', createdBy: authUser.id, createdAt: new Date().toISOString() }
        if (authUser.role !== 'admin' && String(authUser.employeeId) !== String(body.employeeId) && String(authUser.id) !== String(body.employeeId)) return sendJSON(res, 403, { error: 'Forbidden' })
        db.leaves.push(rec)
        saveDb(db)
        return sendJSON(res, 201, rec)
      }

      // GET /leaves or /leaves?employeeId=123
      if (req.method === 'GET') {
        db.leaves = db.leaves || []
        const empQ = url.searchParams.get('employeeId')
        if (empQ) {
          if (!authUser) return sendJSON(res, 401, { error: 'Unauthorized' })
          if (authUser.role !== 'admin' && String(authUser.employeeId) !== String(empQ) && String(authUser.id) !== String(empQ)) return sendJSON(res, 403, { error: 'Forbidden' })
          return sendJSON(res, 200, db.leaves.filter(l => String(l.employeeId) === String(empQ)))
        }
        if (!authUser || authUser.role !== 'admin') return sendJSON(res, 403, { error: 'Forbidden' })
        return sendJSON(res, 200, db.leaves)
      }

      // PATCH /leaves/:id to approve/deny (admin only)
      const lid = parts[1]
      if ((req.method === 'PATCH' || req.method === 'PUT') && lid) {
        if (!authUser || authUser.role !== 'admin') return sendJSON(res, 403, { error: 'Forbidden' })
        const body = await parseBody(req)
        db.leaves = db.leaves || []
        const idx = db.leaves.findIndex(l => String(l.id) === String(lid))
        if (idx === -1) return sendJSON(res, 404, { error: 'Not found' })
        db.leaves[idx] = { ...db.leaves[idx], ...body, reviewedBy: authUser.id, reviewedAt: new Date().toISOString() }
        saveDb(db)
        return sendJSON(res, 200, db.leaves[idx])
      }
    }

    // Salaries endpoints
    if (parts[0] === 'salaries') {
      // POST /salaries { employeeId, amount, month, year } (admin only)
      if (req.method === 'POST') {
        if (!authUser || authUser.role !== 'admin') return sendJSON(res, 403, { error: 'Forbidden' })
        const body = await parseBody(req)
        db.salaries = db.salaries || []
        const nid = nextId(db.salaries)
        const rec = { id: nid, employeeId: body.employeeId, amount: body.amount, month: body.month, year: body.year, createdAt: new Date().toISOString() }
        db.salaries.push(rec)
        saveDb(db)
        return sendJSON(res, 201, rec)
      }

      // GET /salaries or /salaries?employeeId=123
      if (req.method === 'GET') {
        db.salaries = db.salaries || []
        const empQ = url.searchParams.get('employeeId')
        if (empQ) {
          if (!authUser) return sendJSON(res, 401, { error: 'Unauthorized' })
          if (authUser.role !== 'admin' && String(authUser.employeeId) !== String(empQ) && String(authUser.id) !== String(empQ)) return sendJSON(res, 403, { error: 'Forbidden' })
          return sendJSON(res, 200, db.salaries.filter(s => String(s.employeeId) === String(empQ)))
        }
        if (!authUser || authUser.role !== 'admin') return sendJSON(res, 403, { error: 'Forbidden' })
        return sendJSON(res, 200, db.salaries)
      }

      const sid = parts[1]
      if ((req.method === 'PATCH' || req.method === 'PUT') && sid) {
        if (!authUser || authUser.role !== 'admin') return sendJSON(res, 403, { error: 'Forbidden' })
        const body = await parseBody(req)
        db.salaries = db.salaries || []
        const idx = db.salaries.findIndex(s => String(s.id) === String(sid))
        if (idx === -1) return sendJSON(res, 404, { error: 'Not found' })
        db.salaries[idx] = { ...db.salaries[idx], ...body }
        saveDb(db)
        return sendJSON(res, 200, db.salaries[idx])
      }
    }

    // Fallback: simple index
    if (req.method === 'GET' && url.pathname === '/') return sendJSON(res, 200, { ok: true })

    sendJSON(res, 404, { error: 'Not found' })
  } catch (err) {
    console.error(err)
    sendJSON(res, 500, { error: 'Server error' })
  }
})

const port = process.env.PORT || 4000
server.listen(port, () => console.log(`Simple API server listening on ${port}`))
