import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { LanguageProvider } from './context/LanguageContext';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import DeveloperPanel from './pages/DeveloperPanel';
import ProjectManagerPanel from './pages/ProjectManagerPanel';
import CoFounderPanel from './pages/CoFounderPanel';
import OwnerPanel from './pages/OwnerPanel';
import { ROLE_ROUTES } from './lib/icons';

function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="admin-bg flex min-h-screen items-center justify-center text-sm text-pink-300">
        Verifying CodePulse session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={ROLE_ROUTES[user.role] || '/'} replace />;
  }

  return children;
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route
                path="/admin/developer"
                element={
                  <ProtectedRoute allowedRoles={['developer', 'cofounder', 'owner']}>
                    <DeveloperPanel />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/pm"
                element={
                  <ProtectedRoute allowedRoles={['pm', 'cofounder', 'owner']}>
                    <ProjectManagerPanel />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/cofounder"
                element={
                  <ProtectedRoute allowedRoles={['cofounder', 'owner']}>
                    <CoFounderPanel />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/owner"
                element={
                  <ProtectedRoute allowedRoles={['owner']}>
                    <OwnerPanel />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
