import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate,useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import './App.css';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Layout from './components/Layout';
import GunDetail from './pages/GunDetail';
import AdminPanel from './pages/AdminPanel';
import AlarmScreen from './pages/AlarmScreen';
import SessionHistory from './pages/SessionHistory';
import EnergyMonitoring from './pages/EnergyMonitoring';
import { AuthProvider, useAuth } from './context/AuthContext';

function PrivateRoute({ children, allowedRoles }) {
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) return <div>Loading...</div>;

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}





function AppRoutes() {
  // Removed the console.log that referenced undefined variables
  return (
    // <Routes>
    //   {/* <Route path="/GunDetail" element={<GunDetail />} />
    //   <Route path="*" element={<GunDetail />} /> */}
    //   {/* <Route path="/AdminPanel" element={<AdminPanel />} />
    //   <Route path="*" element={<AdminPanel />} /> */}
    //   {/* <Route path="/AlarmScreen" element={<AlarmScreen />} />
    //   <Route path="*" element={<AlarmScreen />} /> */}
    //   {/* <Route path="/Layout" element={<Layout />} />
    //   <Route path="*" element={<Layout />} /> */}
    //   {/* <Route path="/Dashboard" element={<Dashboard />} />
    //   <Route path="*" element={<Dashboard />} /> */}
    //   <Route path="/login" element={<Login />} />
      
    //   <Route path="*" element={<Login />} />
    // </Routes>
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
        <Route index element={<Navigate to="/dashboard" />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="guns/:gunId" element={<GunDetail />} />
        <Route path="energy" element={<EnergyMonitoring />} />
        <Route path="alarms" element={<AlarmScreen />} />
        <Route path="sessions" element={<SessionHistory />} />
        <Route path="admin" element={
          <PrivateRoute requiredRole="admin">
            <AdminPanel />
          </PrivateRoute>
        } />
      </Route>
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
        <Toaster position="top-right" />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;