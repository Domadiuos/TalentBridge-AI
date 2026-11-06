import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import StudentPortal from './components/students/StudentPortal'
import RolePortal from './components/RolePortal'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/student/:studentId" element={<StudentPortal />} />
        <Route path="/quality" element={<RolePortal role="Quality Team" />} />
        <Route path="/engineer" element={<RolePortal role="Engineer" />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
