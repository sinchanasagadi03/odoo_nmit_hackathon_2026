const BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000'

async function request(path, options = {}) {
  const token = localStorage.getItem('token')
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers['Authorization'] = `Bearer ${token}`
  const res = await fetch(`${BASE}${path}`, {
    headers,
    ...options,
  })
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`)
  return res.json()
}

export function listEmployees() {
  return request('/employees')
}

export function getEmployee(id) {
  return request(`/employees/${id}`)
}

export function authLogin(a, b) {
  // support authLogin(email,password) or authLogin({ email, password }) or authLogin({ employeeId, password })
  let body
  if (typeof a === 'object') body = a
  else body = { email: a, password: b }
  return request('/auth/login', { method: 'POST', body: JSON.stringify(body) })
}

export function authRegister(payload) {
  return request('/auth/register', { method: 'POST', body: JSON.stringify(payload) })
}

export function authForgot(email) { return request('/auth/forgot', { method: 'POST', body: JSON.stringify({ email }) }) }
export function authReset(email, token, password) { return request('/auth/reset', { method: 'POST', body: JSON.stringify({ email, token, password }) }) }

export function getUser(id) { return request(`/users/${id}`) }
export function listUsers(role) { const q = role ? `?role=${role}` : ''; return request(`/users${q}`) }
export function updateUser(id, payload) { return request(`/users/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }) }

export function listNotifications(adminId) { const q = adminId ? `?adminId=${adminId}` : ''; return request(`/notifications${q}`) }
export function updateNotification(id, payload) { return request(`/notifications/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }) }

export function createEmployee(payload) {
  return request('/employees', { method: 'POST', body: JSON.stringify(payload) })
}

export function updateEmployee(id, payload) {
  return request(`/employees/${id}`, { method: 'PATCH', body: JSON.stringify(payload) })
}

export function deleteEmployee(id) {
  return request(`/employees/${id}`, { method: 'DELETE' })
}

// Attendance
export function createAttendance(payload) { return request('/attendance', { method: 'POST', body: JSON.stringify(payload) }) }
export function listAttendance(employeeId) { const q = employeeId ? `?employeeId=${employeeId}` : ''; return request(`/attendance${q}`) }

// Leaves
export function createLeave(payload) { return request('/leaves', { method: 'POST', body: JSON.stringify(payload) }) }
export function listLeaves(employeeId) { const q = employeeId ? `?employeeId=${employeeId}` : ''; return request(`/leaves${q}`) }
export function updateLeave(id, payload) { return request(`/leaves/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }) }

// Salaries
export function createSalary(payload) { return request('/salaries', { method: 'POST', body: JSON.stringify(payload) }) }
export function listSalaries(employeeId) { const q = employeeId ? `?employeeId=${employeeId}` : ''; return request(`/salaries${q}`) }
export function updateSalary(id, payload) { return request(`/salaries/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }) }

export default { listEmployees, getEmployee, authLogin, authRegister, createEmployee, updateEmployee, deleteEmployee }
