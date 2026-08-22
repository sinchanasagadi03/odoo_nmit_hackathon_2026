const jsonServer = require('json-server')
const path = require('path')

const server = jsonServer.create()
const router = jsonServer.router(path.join(__dirname, 'db.json'))
const middlewares = jsonServer.defaults()

server.use(middlewares)
server.use(jsonServer.bodyParser)

// Simple login endpoint
server.post('/auth/login', (req, res) => {
  const { email, password } = req.body
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' })
  const db = router.db // lowdb instance
  const users = db.get('users').filter({ email, password }).value()
  if (!users || users.length === 0) return res.status(401).json({ error: 'Invalid credentials' })
  const user = users[0]
  const token = `user-${user.id}`
  res.json({ user, token })
})

// Optional register endpoint that ensures role is set
server.post('/auth/register', (req, res) => {
  const { name, email, password, role, employeeId } = req.body
  if (!email || !password || !name) return res.status(400).json({ error: 'Missing fields' })
  const db = router.db
  const exists = db.get('users').find({ email }).value()
  if (exists) return res.status(409).json({ error: 'User already exists' })
  const newUser = { name, email, password, role: role || 'employee' }
  if (employeeId) newUser.employeeId = employeeId
  const inserted = db.get('users').insert(newUser).write()
  const token = `user-${inserted.id}`
  res.status(201).json({ user: inserted, token })
})

// Let json-server handle the rest (CRUD for employees, etc.)
server.use(router)

const port = process.env.PORT || 4000
server.listen(port, () => {
  console.log(`JSON Server (custom) is running on port ${port}`)
})
