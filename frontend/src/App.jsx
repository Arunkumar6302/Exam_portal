import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/admin/AdminDashboard';
import ExamDetails from './pages/admin/ExamDetails';
import LiveMonitoring from './pages/admin/LiveMonitoring';
import StudentDashboard from './pages/student/StudentDashboard';
import ExamInterface from './pages/exam/ExamInterface';
import ResultWaiting from './pages/student/ResultWaiting';

const ProtectedRoute = ({ children, allowedRole }) => {
  const token = localStorage.getItem('token');
  const role = localStorage.getItem('role');

  if (!token) return <Navigate to="/login" replace />;
  if (role !== allowedRole) return <Navigate to={role === 'admin' ? '/admin' : '/student'} replace />;
  
  return children;
};

const App = () => {
  return (
    <BrowserRouter>
      <div className="app-container">
        <Navbar />
        <div className="main-content">
          <Routes>
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            
            {/* Admin Routes */}
            <Route 
              path="/admin/*" 
              element={
                <ProtectedRoute allowedRole="admin">
                  <Routes>
                    <Route path="/" element={<AdminDashboard />} />
                    <Route path="/exam/:examId" element={<ExamDetails />} />
                  </Routes>
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/admin/monitor/:attemptId" 
              element={
                <ProtectedRoute allowedRole="admin">
                  <LiveMonitoring />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/admin/monitor" 
              element={
                <ProtectedRoute allowedRole="admin">
                  <LiveMonitoring />
                </ProtectedRoute>
              } 
            />

            {/* Student Routes */}
            <Route 
              path="/student" 
              element={
                <ProtectedRoute allowedRole="student">
                  <StudentDashboard />
                </ProtectedRoute>
              } 
            />
            <Route 
               path="/exam/:examId" 
               element={
                 <ProtectedRoute allowedRole="student">
                   <ExamInterface />
                 </ProtectedRoute>
               } 
            />
            <Route 
               path="/result-waiting" 
               element={
                 <ProtectedRoute allowedRole="student">
                   <ResultWaiting />
                 </ProtectedRoute>
               } 
            />
          </Routes>
        </div>
      </div>
    </BrowserRouter>
  );
};

export default App;
