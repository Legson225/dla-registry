// src/App.jsx — DLA Registry v2.2.9
// Routes complètes incluant Centre IA + Admin étendu

import { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchMe } from './store/slices/authSlice';

// ── Pages publiques ───────────────────────────────────────────────────────────
const Login    = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const ApiDocs  = lazy(() => import('./pages/ApiDocs').catch(() => ({ default: () => <div style={{color:'white',padding:32}}>Docs indisponibles</div> })));

// ── Pages utilisateur ─────────────────────────────────────────────────────────
const Dashboard         = lazy(() => import('./pages/Dashboard'));
const Licenses          = lazy(() => import('./pages/Licenses'));
const Pricing           = lazy(() => import('./pages/Pricing'));
const Chat              = lazy(() => import('./pages/Chat'));
const Settings          = lazy(() => import('./pages/Settings'));
const AppsList          = lazy(() => import('./pages/AppsList'));
const AppDetail         = lazy(() => import('./pages/AppDetail'));
const AppIDs            = lazy(() => import('./pages/AppIDs'));
const LicenseValidator  = lazy(() => import('./pages/LicenseValidator').catch(() => ({ default: () => <div style={{color:'white',padding:32}}>Validateur indisponible</div> })));

// ── Pages admin ───────────────────────────────────────────────────────────────
const AdminDashboard    = lazy(() => import('./pages/AdminDashboard'));
const AutonomyDashboard = lazy(() => import('./pages/admin/AutonomyDashboard').catch(() => ({ default: () => <div style={{color:'white',padding:32}}>Centre IA en cours de chargement...</div> })));
const AdminLicenses     = lazy(() => import('./pages/admin/AdminLicenses'));
const AdminFinances     = lazy(() => import('./pages/admin/AdminFinances'));
const AdminSupport      = lazy(() => import('./pages/admin/AdminSupport'));

// ── Spinner de chargement ─────────────────────────────────────────────────────
const Spinner = () => (
  <div style={{ minHeight: '100vh', background: '#020818', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
    <div style={{ textAlign: 'center' }}>
      <div style={{ fontSize: 36, marginBottom: 12 }}>🏛</div>
      <div style={{ width: 32, height: 32, border: '3px solid #1e293b', borderTop: '3px solid #6366f1', borderRadius: '50%', margin: '0 auto 12px', animation: 'spin 0.8s linear infinite' }} />
      <p style={{ color: '#64748b', fontFamily: 'sans-serif', fontSize: 14 }}>Chargement...</p>
    </div>
  </div>
);

// ── Guard routes privées ──────────────────────────────────────────────────────
function PrivateRoute({ children }) {
  const { token, initialized } = useSelector(s => s.auth);
  if (!initialized) return <Spinner />;
  return token ? children : <Navigate to="/login" replace />;
}

// ── Guard routes admin ────────────────────────────────────────────────────────
function AdminRoute({ children }) {
  const { token, user, initialized } = useSelector(s => s.auth);
  if (!initialized) return <Spinner />;
  if (!token) return <Navigate to="/login" replace />;
  if (!['ADMIN', 'SUPER_ADMIN'].includes(user?.role)) return <Navigate to="/dashboard" replace />;
  return children;
}

export default function App() {
  const dispatch = useDispatch();
  const { token } = useSelector(s => s.auth);

  useEffect(() => {
    if (token) dispatch(fetchMe());
  }, []);

  return (
    <Suspense fallback={<Spinner />}>
      <Routes>
        {/* ── Publiques ── */}
        <Route path="/login"    element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/docs"     element={<ApiDocs />} />
        <Route path="/docs/*"   element={<ApiDocs />} />

        {/* ── Utilisateur authentifié ── */}
        <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
        <Route path="/licenses"  element={<PrivateRoute><Licenses /></PrivateRoute>} />
        <Route path="/pricing"   element={<PrivateRoute><Pricing /></PrivateRoute>} />
        <Route path="/chat"      element={<PrivateRoute><Chat /></PrivateRoute>} />
        <Route path="/settings"  element={<PrivateRoute><Settings /></PrivateRoute>} />
        <Route path="/validate"  element={<PrivateRoute><LicenseValidator /></PrivateRoute>} />

        {/* ── Applications utilisateur ── */}
        <Route path="/dashboard/apps"                  element={<PrivateRoute><AppsList /></PrivateRoute>} />
        <Route path="/dashboard/apps/:productCode"     element={<PrivateRoute><AppDetail /></PrivateRoute>} />
        <Route path="/dashboard/apps/:productCode/ids" element={<PrivateRoute><AppIDs /></PrivateRoute>} />

        {/* ── Admin ── */}
        <Route path="/admin"               element={<AdminRoute><AdminDashboard /></AdminRoute>} />
        <Route path="/admin/autonomy"      element={<AdminRoute><AutonomyDashboard /></AdminRoute>} />
        <Route path="/admin/decisions"     element={<AdminRoute><AutonomyDashboard /></AdminRoute>} />
        <Route path="/admin/decisions/:id" element={<AdminRoute><AutonomyDashboard /></AdminRoute>} />

        {/* ── Admin étendu (nouveaux) ── */}
        <Route path="/admin/licenses" element={<AdminRoute><AdminLicenses /></AdminRoute>} />
        <Route path="/admin/finances" element={<AdminRoute><AdminFinances /></AdminRoute>} />
        <Route path="/admin/support"  element={<AdminRoute><AdminSupport /></AdminRoute>} />

        {/* ── Racine & Fallback ── */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Suspense>
  );
}
