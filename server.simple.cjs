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

    // Auth login
    if (req.method === 'POST' && url.pathname === '/auth/login') {
      const body = await parseBody(req)
      const { email, password } = body
      if (!email || !password) return sendJSON(res, 400, { error: 'Email and password required' })
      const user = (db.users || []).find(u => u.email === email && u.password === password)
      if (!user) return sendJSON(res, 401, { error: 'Invalid credentials' })
      return sendJSON(res, 200, { user, token: `user-${user.id}` })
    }

    // Auth register
    if (req.method === 'POST' && url.pathname === '/auth/register') {
      const body = await parseBody(req)
      const { name, email, password, role, employeeId } = body
      if (!name || !email || !password) return sendJSON(res, 400, { error: 'Missing fields' })
      db.users = db.users || []
      if (db.users.find(u => u.email === email)) return sendJSON(res, 409, { error: 'User exists' })
      const id = (db.users.reduce((max, u) => Math.max(max, u.id || 0), 0) + 1)
      const newUser = { id, name, email, password, role: role || 'employee' }
      if (employeeId) newUser.employeeId = employeeId
      db.users.push(newUser)
      saveDb(db)
      return sendJSON(res, 201, { user: newUser, token: `user-${newUser.id}` })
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
        const nid = (db.employees.reduce((max, e) => Math.max(max, e.id || 0), 0) + 1)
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
