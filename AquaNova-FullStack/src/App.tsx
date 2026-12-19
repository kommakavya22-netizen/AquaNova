import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AquaNovaProvider, useAquaNova } from './context/AquaNovaContext';
import { UserRole } from './types/aquanova';
import { ToastContainer } from './components/common/StatusDisplay';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { CitizenDashboard } from './pages/citizen/CitizenDashboard';
import { CoordinatorDashboard } from './pages/coordinator/CoordinatorDashboard';
import { TechnicianDashboard } from './pages/technician/TechnicianDashboard';

const RoleProtectedRoute: React.FC<{
  allowedRole: UserRole;
  children: React.ReactNode;
}> = ({ allowedRole, children }) => {
  const { currentUser, authLoading } = useAquaNova();

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F4F8FB] flex items-center justify-center p-6">
        <div className="bg-white border border-[#DCE6EE] rounded-xl px-6 py-5 text-center shadow-sm">
          <div className="w-6 h-6 border-2 border-[#00B4D8] border-t-transparent rounded-full animate-spin mx-auto mb-2.5" />
          <p className="text-xs font-semibold text-[#071B2B]">Restoring AquaNova session...</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  if (currentUser.role !== allowedRole) {
    if (currentUser.role === 'COORDINATOR') return <Navigate to="/coordinator" replace />;
    if (currentUser.role === 'TECHNICIAN') return <Navigate to="/technician" replace />;
    return <Navigate to="/citizen" replace />;
  }

  return <>{children}</>;
};

export default function App() {
  return (
    <AquaNovaProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />

          <Route
            path="/citizen/*"
            element={
              <RoleProtectedRoute allowedRole="CITIZEN">
                <CitizenDashboard />
              </RoleProtectedRoute>
            }
          />

          <Route
            path="/coordinator/*"
            element={
              <RoleProtectedRoute allowedRole="COORDINATOR">
                <CoordinatorDashboard />
              </RoleProtectedRoute>
            }
          />

          <Route
            path="/technician/*"
            element={
              <RoleProtectedRoute allowedRole="TECHNICIAN">
                <TechnicianDashboard />
              </RoleProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <ToastContainer />
      </BrowserRouter>
    </AquaNovaProvider>
  );
}
