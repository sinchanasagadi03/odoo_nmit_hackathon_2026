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

export function loginUser(email, password) {
  const q = `?email=${encodeURIComponent(email)}&password=${encodeURIComponent(password)}`
  return request(`/users${q}`)
}

export function registerUser(payload) {
  return request('/users', { method: 'POST', body: JSON.stringify(payload) })
}

export default { listEmployees, getEmployee, loginUser, registerUser }
