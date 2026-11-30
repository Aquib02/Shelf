import { Navigate, Route, Routes } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import AdminLayout from '../layouts/AdminLayout';
import ProtectedRoute from '../components/ProtectedRoute';

import HomePage from '../pages/public/HomePage';
import UniversitiesPage from '../pages/public/UniversitiesPage';
import UniversityDetailPage from '../pages/public/UniversityDetailPage';
import AboutPage from '../pages/public/AboutPage';
import NoticesPage from '../pages/public/NoticesPage';
import ResourcesPage from '../pages/resources/ResourcesPage';
import ResourceDetailPage from '../pages/resources/ResourceDetailPage';
import StudentLibraryPage from '../pages/resources/StudentLibraryPage';
import NotificationsPage from '../pages/resources/NotificationsPage';

import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage';
import ResetPasswordPage from '../pages/auth/ResetPasswordPage';

import AdminLoginPage from '../pages/admin/AdminLoginPage';
import AdminDashboardPage from '../pages/admin/AdminDashboardPage';
import AdminUniversitiesPage from '../pages/admin/AdminUniversitiesPage';
import AdminAcademicStructurePage from '../pages/admin/AdminAcademicStructurePage';
import AdminResourcesPage from '../pages/admin/AdminResourcesPage';
import AdminReportsPage from '../pages/admin/AdminReportsPage';
import AdminNoticesPage from '../pages/admin/AdminNoticesPage';
import AdminNotificationsPage from '../pages/admin/AdminNotificationsPage';
import AdminCmsPage from '../pages/admin/AdminCmsPage';
import AdminThemePage from '../pages/admin/AdminThemePage';
import AdminAnalyticsPage from '../pages/admin/AdminAnalyticsPage';
import AdminSettingsPage from '../pages/admin/AdminSettingsPage';
import AdminAuditLogsPage from '../pages/admin/AdminAuditLogsPage';

export default function AppRouter() {
  return (
    <Routes>
      {/* Public & Student Routes */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/universities" element={<UniversitiesPage />} />
        <Route path="/universities/:idOrSlug" element={<UniversityDetailPage />} />
        <Route path="/resources" element={<ResourcesPage />} />
        <Route path="/resources/:id" element={<ResourceDetailPage />} />
        <Route
          path="/library"
          element={
            <ProtectedRoute>
              <StudentLibraryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/notifications"
          element={
            <ProtectedRoute>
              <NotificationsPage />
            </ProtectedRoute>
          }
        />
        <Route path="/notices" element={<NoticesPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
      </Route>

      {/* Separate Super Admin Auth */}
      <Route path="/admin/login" element={<AdminLoginPage />} />

      {/* Protected Super Admin Panel */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute requireRole="super_admin" redirectTo="/admin/login">
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboardPage />} />
        <Route path="universities" element={<AdminUniversitiesPage />} />
        <Route path="academic-structure" element={<AdminAcademicStructurePage />} />
        <Route path="resources" element={<AdminResourcesPage />} />
        <Route path="reports" element={<AdminReportsPage />} />
        <Route path="notices" element={<AdminNoticesPage />} />
        <Route path="notifications" element={<AdminNotificationsPage />} />
        <Route path="cms" element={<AdminCmsPage />} />
        <Route path="theme" element={<AdminThemePage />} />
        <Route path="analytics" element={<AdminAnalyticsPage />} />
        <Route path="settings" element={<AdminSettingsPage />} />
        <Route path="audit-logs" element={<AdminAuditLogsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
