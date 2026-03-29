// frontend/src/App.js
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './hooks/useAuth';
import Layout    from './components/Layout';
import Dashboard from './pages/Dashboard';
import Transactions from './pages/Transactions';
import Analytics from './pages/Analytics';
import Budgets   from './pages/Budgets';
import Insights  from './pages/Insights';
import Login     from './pages/Login';
import Register  from './pages/Register';
import Background3D from './components/Background3D';
import CursorTrail  from './components/CursorTrail';
import Goals    from './pages/Goals';
import NetWorth from './pages/NetWorth';
import './index.css';

function PrivateRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100vh', color:'var(--muted)' }}>Loading…</div>;
  return user ? children : <Navigate to="/login" replace />;
}

function PublicRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  return user ? <Navigate to="/" replace /> : children;
}

export default function App() {
  return (
    <AuthProvider>
      <Background3D />
      <CursorTrail />
      <BrowserRouter>
        <Routes>
          <Route path="/login"    element={<PublicRoute><Login /></PublicRoute>} />
          <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
          <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
            <Route index               element={<Dashboard />} />
            <Route path="transactions" element={<Transactions />} />
            <Route path="analytics"    element={<Analytics />} />
            <Route path="budgets"      element={<Budgets />} />
            <Route path="insights"     element={<Insights />} />
            <Route path="goals"        element={<Goals />} />
            <Route path="networth"     element={<NetWorth />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}