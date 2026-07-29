import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Navigate, Route, Routes } from 'react-router-dom';

import ProtectedRoute from '../components/ProtectedRoute';
import AppProviders from './AppProviders';
import AppShell from './layout/AppShell';
import AppLoader from '../shared/components/ui/Loader/AppLoader';

// Lazy load dashboard components
const CollectorDashboard = lazy(() => import('../components/dashboard/CollectorDashboard'));
const EmployeeDashboard = lazy(() => import('../components/dashboard/EmployeeDashboard'));
const OrganizerDashboard = lazy(() => import('../components/dashboard/OrganizerDashboard'));

// Lazy load page components
const ReportsAnalyticsPage = lazy(() => import('../pages/ReportsAnalyticsPage'));
const AttendancePage = lazy(() => import('../pages/AttendancePage'));
const CreateMeetingPage = lazy(() => import('../pages/CreateMeetingPage'));
const DepartmentManagerPage = lazy(() => import('../pages/DepartmentManagerPage'));
const DepartmentPerformancePage = lazy(() => import('../pages/DepartmentPerformancePage'));
const EditMeetingPage = lazy(() => import('../pages/EditMeetingPage'));
const LoginPage = lazy(() => import('../pages/LoginPage'));
const MeetingDetailPage = lazy(() => import('../pages/MeetingDetailPage'));
const MeetingListPage = lazy(() => import('../pages/MeetingListPage'));
const MomPage = lazy(() => import('../pages/MomPage'));
const MyTasksPage = lazy(() => import('../pages/MyTasksPage'));
const ProfilePage = lazy(() => import('../pages/ProfilePage'));
const TaskAssignmentPage = lazy(() => import('../pages/TaskAssignmentPage'));
const TaskDetailPage = lazy(() => import('../pages/TaskDetailPage'));
const TaskMonitorPage = lazy(() => import('../pages/TaskMonitorPage'));
const UserLogs = lazy(() => import('../pages/UserLogs'));

const PageLoader = () => (
  <div className="d-flex align-items-center justify-content-center min-vh-100 bg-light">
    <div className="d-flex flex-column align-items-center gap-4">
      <AppLoader size={48} />
      <p className="small fw-bold text-secondary text-uppercase tracking-widest mb-0">Loading...</p>
    </div>
  </div>
);

const AppRouter = () => {
  return (
    <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AppProviders>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<LoginPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/*"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <Routes>
                      <Route
                        path="/dashboard/collector"
                        element={
                          <ProtectedRoute allowedRoles={['ROLE_COLLECTOR', 'COLLECTOR']}>
                            <CollectorDashboard />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/dashboard/organizer"
                        element={
                          <ProtectedRoute allowedRoles={['ROLE_ORGANIZER', 'ORGANIZER']}>
                            <OrganizerDashboard />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/dashboard/employee"
                        element={
                          <ProtectedRoute allowedRoles={['ROLE_EMPLOYEE', 'EMPLOYEE', 'ROLE_ORGANIZER', 'ORGANIZER', 'ROLE_COLLECTOR', 'COLLECTOR']}>
                            <EmployeeDashboard />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/meetings"
                        element={
                          <ProtectedRoute allowedRoles={['ROLE_ORGANIZER', 'ORGANIZER', 'ROLE_COLLECTOR', 'COLLECTOR', 'ROLE_EMPLOYEE', 'EMPLOYEE']}>
                            <MeetingListPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/meetings/create"
                        element={
                          <ProtectedRoute allowedRoles={['ROLE_ORGANIZER', 'ORGANIZER']}>
                            <CreateMeetingPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/meetings/create/departments"
                        element={
                          <ProtectedRoute allowedRoles={['ROLE_ORGANIZER', 'ORGANIZER']}>
                            <DepartmentManagerPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/meetings/edit/:id"
                        element={
                          <ProtectedRoute allowedRoles={['ROLE_ORGANIZER', 'ORGANIZER']}>
                            <EditMeetingPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route path="/meetings/:id" element={<MeetingDetailPage />} />
                      <Route
                        path="/meetings/:id/attendance"
                        element={
                          <ProtectedRoute allowedRoles={['ROLE_ORGANIZER', 'ORGANIZER']}>
                            <AttendancePage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/meetings/:id/mom"
                        element={
                          <ProtectedRoute allowedRoles={['ROLE_ORGANIZER', 'ORGANIZER', 'ROLE_COLLECTOR', 'COLLECTOR']}>
                            <MomPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/meetings/:id/tasks"
                        element={
                          <ProtectedRoute allowedRoles={['ROLE_ORGANIZER', 'ORGANIZER']}>
                            <TaskAssignmentPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route path="/tasks" element={<MyTasksPage />} />
                      <Route path="/tasks/:id" element={<TaskDetailPage />} />
                      <Route
                        path="/tasks/monitor"
                        element={
                          <ProtectedRoute allowedRoles={['ROLE_ORGANIZER', 'ORGANIZER', 'ROLE_COLLECTOR', 'COLLECTOR']}>
                            <TaskMonitorPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route path="/profile" element={<ProfilePage />} />
                      <Route
                        path="/reports"
                        element={
                          <ProtectedRoute allowedRoles={['ROLE_ORGANIZER', 'ORGANIZER', 'ROLE_COLLECTOR', 'COLLECTOR']}>
                            <ReportsAnalyticsPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/analytics"
                        element={
                          <ProtectedRoute allowedRoles={['ROLE_ORGANIZER', 'ORGANIZER', 'ROLE_COLLECTOR', 'COLLECTOR']}>
                            <ReportsAnalyticsPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/performance"
                        element={
                          <ProtectedRoute allowedRoles={['ROLE_ORGANIZER', 'ORGANIZER', 'ROLE_COLLECTOR', 'COLLECTOR']}>
                            <DepartmentPerformancePage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/user-logs"
                        element={
                          <ProtectedRoute allowedRoles={['ROLE_ORGANIZER', 'ORGANIZER', 'ROLE_COLLECTOR', 'COLLECTOR']}>
                            <UserLogs />
                          </ProtectedRoute>
                        }
                      />
                      <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                  </AppShell>
                </ProtectedRoute>
              }
            />
          </Routes>
        </Suspense>
      </AppProviders>
    </Router>
  );
};

export default AppRouter;
