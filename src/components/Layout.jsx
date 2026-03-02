import { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FiHome, FiCalendar, FiUsers, FiGrid, FiUpload, FiLogOut, FiMenu, FiX, FiUser, FiFileText, FiBell, FiBarChart2 } from 'react-icons/fi';
import api from '../services/api';
import Echo from 'laravel-echo';
import windowPusher from 'pusher-js';
import { motion, AnimatePresence } from 'framer-motion';
import '../styles/Layout.css';

const Layout = () => {
    const { user, logout, isAdmin, isExecutive } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [notifications, setNotifications] = useState([]);
    const [showNotifications, setShowNotifications] = useState(false);

    useEffect(() => {
        if (user) {
            fetchNotifications();

            // Initialize Laravel Echo with Pusher
            window.Pusher = windowPusher;
            const echo = new Echo({
                broadcaster: 'pusher',
                key: import.meta.env.VITE_PUSHER_APP_KEY,
                cluster: import.meta.env.VITE_PUSHER_APP_CLUSTER,
                forceTLS: import.meta.env.VITE_PUSHER_SCHEME === 'https',
                authEndpoint: `${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/broadcasting/auth`,
                auth: {
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem('token')}`
                    }
                }
            });

            // Subscribe to private user channel
            const channel = echo.private(`notifications.${user.id}`)
                .listen('.notification.created', (e) => {
                    // Prepend new real-time notification
                    if (e.notification) {
                        setNotifications(prev => [e.notification, ...prev]);
                    }
                });

            return () => {
                channel.stopListening('.notification.created');
                echo.leaveChannel(`notifications.${user.id}`);
            };
        }
    }, [user]);

    const fetchNotifications = async () => {
        try {
            const res = await api.get('/notifications');
            setNotifications(res.data);
        } catch (error) {
            console.error('Failed to fetch notifications', error);
        }
    };

    const markAsRead = async (id) => {
        try {
            await api.patch(`/notifications/${id}/read`);
            setNotifications(notifications.filter(n => n.id !== id));
        } catch (error) {
            console.error('Failed to mark notification as read', error);
        }
    };

    const markAllAsRead = async () => {
        try {
            await api.patch('/notifications/read-all');
            setNotifications([]);
            setShowNotifications(false);
        } catch (error) {
            console.error('Failed to mark all notifications as read', error);
        }
    };

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    const navItems = [
        { to: '/dashboard', icon: <FiHome />, label: 'Dashboard', show: true },
        { to: '/activities', icon: <FiCalendar />, label: 'Activities', show: true },
        { to: '/activities/timeline', icon: <FiCalendar />, label: 'Timeline', show: true },
        { to: '/calendar', icon: <FiCalendar />, label: 'Calendar', show: true },
        { to: '/reports', icon: <FiBarChart2 />, label: 'Reports', show: true },
        { to: '/departments', icon: <FiGrid />, label: 'Departments', show: isAdmin },
        { to: '/users', icon: <FiUsers />, label: 'Users', show: isAdmin },
        { to: '/import', icon: <FiUpload />, label: 'Import Excel', show: isAdmin },
        { to: '/audit-logs', icon: <FiFileText />, label: 'Audit Logs', show: isAdmin },
        { to: '/profile', icon: <FiUser />, label: 'Profile', show: true },
    ];

    const getRoleBadge = (role) => {
        const map = {
            super_admin: { label: 'Super Admin', color: 'danger' },
            admin: { label: 'Admin', color: 'warning' },
            focal_person: { label: 'Focal Person', color: 'info' },
            program_manager: { label: 'Program Manager', color: 'primary' },
            executive: { label: 'Executive', color: 'success' },
        };
        return map[role] || { label: role, color: 'secondary' };
    };

    const badge = getRoleBadge(user?.role);

    return (
        <div className="layout-wrapper">
            {/* Mobile Overlay */}
            {sidebarOpen && (
                <div className="sidebar-overlay d-md-none" onClick={() => setSidebarOpen(false)}></div>
            )}

            {/* Sidebar */}
            <aside className={`sidebar ${sidebarOpen ? 'open' : 'closed'}`}>
                <div className="sidebar-header">
                    <div className="sidebar-brand">
                        <span className="brand-icon">📊</span>
                        {sidebarOpen && <span className="brand-text">APMS</span>}
                    </div>
                    {/* Mobile Close Button */}
                    <button className="sidebar-toggle d-md-none" onClick={() => setSidebarOpen(false)}>
                        <FiX />
                    </button>
                    {/* Desktop Toggle Button */}
                    <button className="sidebar-toggle d-none d-md-flex" onClick={() => setSidebarOpen(!sidebarOpen)}>
                        {sidebarOpen ? <FiX /> : <FiMenu />}
                    </button>
                </div>

                <nav className="sidebar-nav">
                    {navItems.filter(item => item.show).map((item) => (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            end={true}
                            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                        >
                            <span className="sidebar-icon">{item.icon}</span>
                            {sidebarOpen && <span className="sidebar-label">{item.label}</span>}
                        </NavLink>
                    ))}
                </nav>

                <div className="sidebar-footer">
                    {sidebarOpen && (
                        <div className="user-info">
                            <div className="user-name">{user?.name}</div>
                            <span className={`badge bg-${badge.color}`}>{badge.label}</span>
                        </div>
                    )}
                    <button className="sidebar-link logout-btn" onClick={handleLogout}>
                        <span className="sidebar-icon"><FiLogOut /></span>
                        {sidebarOpen && <span className="sidebar-label">Logout</span>}
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className={`main-content ${sidebarOpen ? '' : 'expanded'}`}>
                {/* Topbar */}
                <div className="topbar d-flex align-items-center bg-white px-3 py-2 border-bottom mb-4 shadow-sm">
                    {/* Mobile Hamburger Menu */}
                    <button
                        className="btn btn-icon d-md-none border-0 text-secondary p-2 me-auto"
                        onClick={() => setSidebarOpen(true)}
                    >
                        <FiMenu size={24} />
                    </button>

                    <div className="ms-auto position-relative">
                        <button
                            className="btn btn-icon position-relative border-0 bg-transparent text-secondary p-2"
                            onClick={() => setShowNotifications(!showNotifications)}
                        >
                            <FiBell size={22} />
                            {notifications.length > 0 && (
                                <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger" style={{ fontSize: '0.65rem' }}>
                                    {notifications.length}
                                </span>
                            )}
                        </button>

                        {/* Notifications Dropdown */}
                        {showNotifications && (
                            <div className="notifications-dropdown shadow bg-white rounded border position-absolute end-0 mt-2" style={{ width: '300px', zIndex: 1050, maxHeight: '400px', overflowY: 'auto' }}>
                                <div className="p-2 border-bottom d-flex justify-content-between align-items-center">
                                    <strong className="text-secondary">Notifications</strong>
                                    {notifications.length > 0 && (
                                        <button className="btn btn-sm btn-link text-decoration-none py-0" onClick={markAllAsRead}>
                                            Mark all as read
                                        </button>
                                    )}
                                </div>
                                <div className="list-group list-group-flush">
                                    {notifications.length === 0 ? (
                                        <div className="p-3 text-center text-muted small">No new notifications</div>
                                    ) : (
                                        notifications.map(n => (
                                            <div key={n.id} className="list-group-item list-group-item-action p-2 d-flex justify-content-between align-items-start" style={{ cursor: 'pointer' }} onClick={() => markAsRead(n.id)}>
                                                <div className="me-2 small" style={{ lineHeight: '1.2' }}>
                                                    <div className="text-dark">{n.message}</div>
                                                    <div className="text-muted mt-1" style={{ fontSize: '0.7rem' }}>
                                                        {new Date(n.created_at).toLocaleDateString()} {new Date(n.created_at).toLocaleTimeString()}
                                                    </div>
                                                </div>
                                                <button className="btn btn-sm text-muted p-0 border-0 bg-transparent" onClick={(e) => { e.stopPropagation(); markAsRead(n.id); }}>
                                                    <FiX size={14} />
                                                </button>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <div className="content-container p-4">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={location.pathname}
                            initial={{ opacity: 0, y: 15 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -15 }}
                            transition={{ duration: 0.3 }}
                        >
                            <Outlet />
                        </motion.div>
                    </AnimatePresence>
                </div>
            </main>
        </div>
    );
};

export default Layout;
