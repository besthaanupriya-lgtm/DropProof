import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ApartmentDashboard from './pages/apartment/ApartmentDashboard';
import TanksPage from './pages/apartment/TanksPage';
import OrdersPage from './pages/apartment/OrdersPage';
import SupplierDashboard from './pages/supplier/SupplierDashboard';
import SupplierOrdersPage from './pages/supplier/SupplierOrdersPage';
import VehiclesPage from './pages/supplier/VehiclesPage';
import DeliveriesPage from './pages/shared/DeliveriesPage';
import DeliveryDetailPage from './pages/shared/DeliveryDetailPage';
import DisputesPage from './pages/shared/DisputesPage';
import DisputeDetailPage from './pages/shared/DisputeDetailPage';
import ProfilePage from './pages/shared/ProfilePage';
import AdminDashboard from './pages/admin/AdminDashboard';
import { getDefaultRouteForRole } from './utilities/format';

function RoleHomeRedirect() {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/dashboard" element={<RoleHomeRedirect />} />

          <Route
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            {/* Apartment Routes */}
            <Route
              path="/apartment/dashboard"
              element={
                <ProtectedRoute roles={['apartment_admin']}>
                  <ApartmentDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/apartment/tanks"
              element={
                <ProtectedRoute roles={['apartment_admin']}>
                  <TanksPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/apartment/orders"
              element={
                <ProtectedRoute roles={['apartment_admin']}>
                  <OrdersPage />
                </ProtectedRoute>
              }
            />

            {/* Supplier Routes */}
            <Route
              path="/supplier/dashboard"
              element={
                <ProtectedRoute roles={['supplier']}>
                  <SupplierDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/supplier/orders"
              element={
                <ProtectedRoute roles={['supplier']}>
                  <SupplierOrdersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/supplier/vehicles"
              element={
                <ProtectedRoute roles={['supplier']}>
                  <VehiclesPage />
                </ProtectedRoute>
              }
            />

            {/* Admin Routes */}
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute roles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />

            {/* Shared Authenticated Routes */}
            <Route path="/deliveries" element={<DeliveriesPage />} />
            <Route path="/deliveries/:id" element={<DeliveryDetailPage />} />
            <Route path="/disputes" element={<DisputesPage />} />
            <Route path="/disputes/:id" element={<DisputeDetailPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
