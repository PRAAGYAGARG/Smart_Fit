import React, { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoadingScreen from './components/LoadingScreen';
import AppShell from './components/AppShell';
import ActivityModal from './components/ActivityModal';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import ActivitiesPage from './pages/ActivitiesPage';
import ActivityDetailPage from './pages/ActivityDetailPage';
import InsightsPage from './pages/InsightsPage';
import SecurityPage from './pages/SecurityPage';

function ProtectedArea() {
  const { isAuthenticated } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);
  const [modalInitialType, setModalInitialType] = useState('TREADMILL');
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [toast, setToast] = useState('');

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const openModal = (initialType = 'TREADMILL') => {
    setModalInitialType(typeof initialType === 'string' ? initialType : 'TREADMILL');
    setModalOpen(true);
  };

  const handleCreated = () => {
    setRefreshTrigger((prev) => prev + 1);
    setToast('Workout saved! Your SmartFit Coach is preparing personalized tips...');
    setTimeout(() => setToast(''), 5500);
  };

  return (
    <AppShell onOpenLogModal={() => openModal('TREADMILL')}>
      {toast && (
        <div className="alert alert-success" style={{ marginBottom: 4 }}>
          <span>{toast}</span>
        </div>
      )}

      <Routes>
        <Route
          path="/"
          element={
            <DashboardPage
              refreshTrigger={refreshTrigger}
              onOpenLogModal={openModal}
            />
          }
        />
        <Route
          path="/activities"
          element={
            <ActivitiesPage
              refreshTrigger={refreshTrigger}
              onOpenLogModal={openModal}
            />
          }
        />
        <Route path="/activities/:id" element={<ActivityDetailPage />} />
        <Route path="/insights" element={<InsightsPage refreshTrigger={refreshTrigger} />} />
        <Route path="/security" element={<SecurityPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <ActivityModal
        open={modalOpen}
        initialType={modalInitialType}
        onClose={() => setModalOpen(false)}
        onCreated={handleCreated}
      />
    </AppShell>
  );
}

function AppRoutes() {
  const { isBootstrapping, isAuthenticated } = useAuth();

  if (isBootstrapping) {
    return <LoadingScreen message="Loading your SmartFit profile..." />;
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to="/" replace /> : <AuthPage mode="login" />}
      />
      <Route
        path="/signup"
        element={isAuthenticated ? <Navigate to="/" replace /> : <AuthPage mode="signup" />}
      />
      <Route path="/*" element={<ProtectedArea />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
