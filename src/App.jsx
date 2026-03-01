import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Activities from './pages/Activities';
import Users from './pages/Users';
import Departments from './pages/Departments';
import ImportExcel from './pages/ImportExcel';
import Profile from './pages/Profile';
import AuditLogs from './pages/AuditLogs';
import Timeline from './pages/Timeline';
import CalendarView from './pages/CalendarView';
import Reports from './pages/Reports';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import 'bootstrap/dist/css/bootstrap.min.css';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

const queryClient = new QueryClient();
import 'bootstrap/dist/css/bootstrap.min.css';

function App() {
    return (
        <QueryClientProvider client={queryClient}>
            <AuthProvider>
                <BrowserRouter>
                    <Routes>
                        <Route path="/login" element={<Login />} />

                        {/* Protected routes with Layout */}
                        <Route
                            element={
                                <ProtectedRoute>
                                    <Layout />
                                </ProtectedRoute>
                            }
                        >
                            <Route path="/dashboard" element={<Dashboard />} />
                            <Route path="/activities" element={<Activities />} />
                            <Route path="/activities/timeline" element={<Timeline />} />
                            <Route path="/calendar" element={<CalendarView />} />
                            <Route path="/reports" element={<Reports />} />
                            <Route
                                path="/departments"
                                element={
                                    <ProtectedRoute roles={['super_admin', 'admin']}>
                                        <Departments />
                                    </ProtectedRoute>
                                }
                            />
                            <Route
                                path="/users"
                                element={
                                    <ProtectedRoute roles={['super_admin', 'admin']}>
                                        <Users />
                                    </ProtectedRoute>
                                }
                            />
                            <Route
                                path="/import"
                                element={
                                    <ProtectedRoute roles={['super_admin', 'admin']}>
                                        <ImportExcel />
                                    </ProtectedRoute>
                                }
                            />
                            <Route path="/profile" element={<Profile />} />
                            <Route
                                path="/audit-logs"
                                element={
                                    <ProtectedRoute roles={['super_admin', 'admin']}>
                                        <AuditLogs />
                                    </ProtectedRoute>
                                }
                            />
                        </Route>

                        {/* Default redirect */}
                        <Route path="*" element={<Navigate to="/dashboard" replace />} />
                    </Routes>
                </BrowserRouter>
                <ToastContainer position="top-right" autoClose={3000} theme="colored" />
            </AuthProvider>
            <ReactQueryDevtools initialIsOpen={false} />
        </QueryClientProvider>
    );
}

export default App;
