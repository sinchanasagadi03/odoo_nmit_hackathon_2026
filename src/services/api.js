const BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000'

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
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

export function authLogin(email, password) {
  return request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) })
}

export function authRegister(payload) {
  return request('/auth/register', { method: 'POST', body: JSON.stringify(payload) })
}

export function createEmployee(payload) {
  return request('/employees', { method: 'POST', body: JSON.stringify(payload) })
}

export function updateEmployee(id, payload) {
  return request(`/employees/${id}`, { method: 'PATCH', body: JSON.stringify(payload) })
}

export function deleteEmployee(id) {
  return request(`/employees/${id}`, { method: 'DELETE' })
}

export default { listEmployees, getEmployee, authLogin, authRegister, createEmployee, updateEmployee, deleteEmployee }
