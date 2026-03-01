import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { toast } from 'react-toastify';
import { FiUser, FiLock, FiSave } from 'react-icons/fi';
import { motion } from 'framer-motion';

const Profile = () => {
    const { user, login } = useAuth();
    const [profileForm, setProfileForm] = useState({
        name: user?.name || '',
        phone: user?.phone || '',
    });
    const [passwordForm, setPasswordForm] = useState({
        current_password: '',
        password: '',
        password_confirmation: '',
    });
    const [profileLoading, setProfileLoading] = useState(false);
    const [passwordLoading, setPasswordLoading] = useState(false);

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

    const handleProfileSubmit = async (e) => {
        e.preventDefault();
        setProfileLoading(true);
        try {
            const res = await api.put('/profile', profileForm);
            // Update stored user data
            localStorage.setItem('user', JSON.stringify(res.data));
            toast.success('Profile updated successfully!');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Error updating profile');
        } finally {
            setProfileLoading(false);
        }
    };

    const handlePasswordSubmit = async (e) => {
        e.preventDefault();
        if (passwordForm.password !== passwordForm.password_confirmation) {
            toast.error('Passwords do not match');
            return;
        }
        setPasswordLoading(true);
        try {
            await api.put('/change-password', passwordForm);
            toast.success('Password changed successfully!');
            setPasswordForm({ current_password: '', password: '', password_confirmation: '' });
        } catch (err) {
            toast.error(err.response?.data?.message || err.response?.data?.errors?.current_password?.[0] || 'Error changing password');
        } finally {
            setPasswordLoading(false);
        }
    };

    const badge = getRoleBadge(user?.role);

    return (
        <div>
            <div className="page-header">
                <h1>Profile & Settings</h1>
                <p>Manage your account information</p>
            </div>

            <div className="row g-4">
                {/* User Info Card */}
                <motion.div
                    className="col-md-4"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.4 }}
                >
                    <div className="card border-0 shadow-sm">
                        <div className="card-body text-center py-4">
                            <div style={{
                                width: 80, height: 80, borderRadius: '50%',
                                background: 'linear-gradient(135deg, #3B82F6, #10b981)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                margin: '0 auto 16px', fontSize: 32, color: '#fff'
                            }}>
                                {user?.name?.charAt(0)?.toUpperCase()}
                            </div>
                            <h5 className="mb-1">{user?.name}</h5>
                            <p className="text-muted mb-2">{user?.email}</p>
                            <span className={`badge bg-${badge.color} mb-2`}>{badge.label}</span>
                            {user?.department && (
                                <p className="text-muted small mb-0">📌 {user.department.name}</p>
                            )}
                            {user?.phone && (
                                <p className="text-muted small mb-0">📞 {user.phone}</p>
                            )}
                        </div>
                    </div>
                </motion.div>

                {/* Edit Profile */}
                <motion.div
                    className="col-md-8"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.4, delay: 0.1 }}
                >
                    <div className="card border-0 shadow-sm mb-4">
                        <div className="card-header bg-white border-0 pt-3">
                            <h5 className="mb-0"><FiUser className="me-2" />Edit Profile</h5>
                        </div>
                        <div className="card-body">
                            <form onSubmit={handleProfileSubmit}>
                                <div className="mb-3">
                                    <label className="form-label">Email</label>
                                    <input type="email" className="form-control" value={user?.email || ''} disabled />
                                    <small className="text-muted">Email cannot be changed</small>
                                </div>
                                <div className="mb-3">
                                    <label className="form-label">Name</label>
                                    <input
                                        type="text" className="form-control"
                                        value={profileForm.name}
                                        onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="mb-3">
                                    <label className="form-label">Phone</label>
                                    <input
                                        type="text" className="form-control"
                                        value={profileForm.phone}
                                        onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                                        placeholder="e.g. 08012345678"
                                    />
                                </div>
                                <button type="submit" className="btn btn-primary" disabled={profileLoading}>
                                    {profileLoading ? (
                                        <>
                                            <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                            Saving...
                                        </>
                                    ) : (
                                        <>
                                            <FiSave className="me-1" />
                                            Save Changes
                                        </>
                                    )}
                                </button>
                            </form>
                        </div>
                    </div>

                    {/* Change Password */}
                    <motion.div
                        className="card border-0 shadow-sm"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, delay: 0.2 }}
                    >
                        <div className="card-header bg-white border-0 pt-3">
                            <h5 className="mb-0"><FiLock className="me-2" />Change Password</h5>
                        </div>
                        <div className="card-body">
                            <form onSubmit={handlePasswordSubmit}>
                                <div className="mb-3">
                                    <label className="form-label">Current Password</label>
                                    <input
                                        type="password" className="form-control"
                                        value={passwordForm.current_password}
                                        onChange={(e) => setPasswordForm({ ...passwordForm, current_password: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="mb-3">
                                    <label className="form-label">New Password</label>
                                    <input
                                        type="password" className="form-control"
                                        value={passwordForm.password}
                                        onChange={(e) => setPasswordForm({ ...passwordForm, password: e.target.value })}
                                        required minLength={8}
                                    />
                                </div>
                                <div className="mb-3">
                                    <label className="form-label">Confirm New Password</label>
                                    <input
                                        type="password" className="form-control"
                                        value={passwordForm.password_confirmation}
                                        onChange={(e) => setPasswordForm({ ...passwordForm, password_confirmation: e.target.value })}
                                        required minLength={8}
                                    />
                                </div>
                                <button type="submit" className="btn btn-warning" disabled={passwordLoading}>
                                    {passwordLoading ? (
                                        <>
                                            <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                            Changing...
                                        </>
                                    ) : (
                                        <>
                                            <FiLock className="me-1" />
                                            Change Password
                                        </>
                                    )}
                                </button>
                            </form>
                        </div>
                    </motion.div>
                </motion.div>
            </div>
        </div>
    );
};

export default Profile;
