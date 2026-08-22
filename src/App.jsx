
import './App.css'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Auth/Login'
import Register from './pages/Auth/Register'
import Dashboard from './pages/Dashboard'
import EmployeeList from './pages/employees/EmployeeList'
import EmployeeDetail from './pages/employees/EmployeeDetail'
import Attendance from './pages/Attendance'
import Leave from './pages/Leave'
import Salary from './pages/Salary'
import AdminSettings from './pages/admin/Settings'
import NotificationsPage from './pages/admin/Notifications'

function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/"
          element={<Navigate to="/dashboard" replace />}
        />
        <Route
          path="/dashboard"
          element={<ProtectedRoute><Dashboard /></ProtectedRoute>}
        />
        <Route
          path="/employees"
          element={<ProtectedRoute roles={["admin"]}><EmployeeList /></ProtectedRoute>}
        />
        <Route
          path="/employees/:id"
          element={<ProtectedRoute><EmployeeDetail /></ProtectedRoute>}
        />
        <Route path="/attendance" element={<ProtectedRoute><Attendance /></ProtectedRoute>} />
        <Route path="/leave" element={<ProtectedRoute><Leave /></ProtectedRoute>} />
        <Route path="/salary" element={<ProtectedRoute roles={["admin"]}><Salary /></ProtectedRoute>} />
        <Route path="/admin/settings" element={<ProtectedRoute roles={["admin"]}><AdminSettings /></ProtectedRoute>} />
        <Route path="/admin/notifications" element={<ProtectedRoute roles={["admin"]}><NotificationsPage /></ProtectedRoute>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
