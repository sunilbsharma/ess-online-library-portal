import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell, AppTheme } from './components/AppShell';
import { AuthProvider, useAuth } from './components/AuthContext';
import { CataloguePage } from './pages/CataloguePage';
import { MemberHomePage } from './pages/MemberHomePage';
import { LoansPage } from './pages/LoansPage';
import { HoldsPage } from './pages/HoldsPage';
import { AssistantPage } from './pages/AssistantPage';
import { StaffPage } from './pages/StaffPage';
import { LoginPage, CreateAccountPage } from './pages/AuthPages';
import './styles.css';

function Protected({ children }: { children: React.ReactNode }) {
  const { member, loading } = useAuth();
  if (loading) return <div className="auth-loading">Loading your library…</div>;
  return member ? <>{children}</> : <Navigate to="/login" replace />;
}

function PortalRoutes() {
  const { member, loading } = useAuth();
  if (loading) return <div className="auth-loading">Loading your library…</div>;
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/create-account" element={<CreateAccountPage />} />
      <Route path="*" element={
        member ? (
          <AppShell>
            <Routes>
              <Route path="/" element={<CataloguePage />} />
              <Route path="/member" element={<MemberHomePage />} />
              <Route path="/member/loans" element={<LoansPage />} />
              <Route path="/member/holds" element={<HoldsPage />} />
              <Route path="/assistant" element={<AssistantPage />} />
              <Route path="/staff/circulation" element={<Protected><StaffPage /></Protected>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppShell>
        ) : <Navigate to="/login" replace />
      } />
    </Routes>
  );
}

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AuthProvider>
        <AppTheme>
          <PortalRoutes />
        </AppTheme>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
