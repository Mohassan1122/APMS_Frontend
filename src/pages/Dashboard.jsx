import { useAuth } from '../context/AuthContext';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';
import { FiCheckCircle, FiClock, FiAlertCircle, FiActivity } from 'react-icons/fi';
import { SkeletonChart, SkeletonCard } from '../components/Skeletons';
import { motion } from 'framer-motion';

const COLORS = ['#27ae60', '#2563EB', '#f39c12', '#e74c3c'];

const Dashboard = () => {
    const { user, isFocalPerson, isExecutive } = useAuth();
    const { data: summary, isLoading: isLoadingSummary } = useQuery({
        queryKey: ['dashboard', 'summary'],
        queryFn: async () => {
            const res = await api.get('/dashboard/summary');
            return res.data;
        }
    });

    const { data: deptData = [], isLoading: isLoadingDept } = useQuery({
        queryKey: ['dashboard', 'departments'],
        queryFn: async () => {
            const res = await api.get('/dashboard/departments');
            return res.data;
        }
    });

    const { data: weeklyData = [], isLoading: isLoadingWeekly } = useQuery({
        queryKey: ['dashboard', 'weekly'],
        queryFn: async () => {
            const res = await api.get('/dashboard/weekly');
            return res.data;
        }
    });

    const loading = isLoadingSummary || isLoadingDept || isLoadingWeekly;

    if (loading) {
        return (
            <div>
                <div className="page-header mb-4">
                    <SkeletonCard style={{ height: '80px', width: '30%' }} />
                </div>
                <div className="row g-4 mb-4 row-cols-2 row-cols-md-5">
                    {Array.from({ length: 5 }).map((_, i) => (
                        <div className="col" key={i}>
                            <SkeletonCard style={{ height: '100px' }} />
                        </div>
                    ))}
                </div>
                <div className="row g-4 mb-4">
                    <div className="col-md-5">
                        <SkeletonChart height={300} />
                    </div>
                    <div className="col-md-7">
                        <SkeletonChart height={300} />
                    </div>
                </div>
            </div>
        );
    }

    const pieData = summary ? [
        { name: 'Completed', value: summary.completed },
        { name: 'Ongoing', value: summary.ongoing },
        { name: 'Pending', value: summary.pending },
        { name: 'Delayed', value: summary.delayed },
    ] : [];

    return (
        <div>
            <div className="page-header">
                <h1>Dashboard</h1>
                <p>Welcome back, {user?.name}. Here's your activity overview.</p>
                {isFocalPerson && user?.department && (
                    <p className="text-muted mb-0"><small>📌 Showing activities for <strong>{user.department.name}</strong></small></p>
                )}
                {isExecutive && (
                    <p className="text-muted mb-0"><small>📊 Executive Overview — All Departments</small></p>
                )}
            </div>

            {/* KPI Cards */}
            <div className="row g-4 mb-4 row-cols-2 row-cols-md-5">
                {[
                    { title: 'Total Activities', value: summary?.total || 0, icon: <FiActivity />, color: '#2563EB', bg: 'rgba(37, 99, 235, 0.1)' },
                    { title: 'Completed', value: summary?.completed || 0, icon: <FiCheckCircle />, color: '#27ae60', bg: 'rgba(39, 174, 96, 0.1)' },
                    { title: 'Ongoing', value: summary?.ongoing || 0, icon: <FiClock />, color: '#2563EB', bg: 'rgba(37, 99, 235, 0.1)' },
                    { title: 'Pending', value: summary?.pending || 0, icon: <FiAlertCircle />, color: '#f39c12', bg: 'rgba(243, 156, 18, 0.1)' },
                    { title: 'Delayed', value: summary?.delayed || 0, icon: <FiAlertCircle />, color: '#e74c3c', bg: 'rgba(231, 76, 60, 0.1)' }
                ].map((stat, index) => (
                    <motion.div
                        className="col"
                        key={index}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: index * 0.1 }}
                    >
                        <div className="stat-card">
                            <div className="stat-icon" style={{ background: stat.bg, color: stat.color }}>
                                {stat.icon}
                            </div>
                            <div className="stat-value">{stat.value}</div>
                            <div className="stat-label">{stat.title}</div>
                        </div>
                    </motion.div>
                ))}
            </div>

            {/* Completion Rate */}
            {summary && (
                <div className="row mb-4">
                    <div className="col-12">
                        <div className="chart-card">
                            <h5>Overall Completion Rate</h5>
                            <div className="progress" style={{ height: '24px', borderRadius: '12px' }}>
                                <div
                                    className="progress-bar bg-success"
                                    style={{ width: `${summary.completion_rate}%`, borderRadius: '12px' }}
                                >
                                    {summary.completion_rate}%
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Charts */}
            <div className="row g-4 mb-4">
                <motion.div
                    className="col-md-5"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.4 }}
                >
                    <div className="chart-card">
                        <h5>Status Distribution</h5>
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie data={pieData} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                                    {pieData.map((_, index) => (
                                        <Cell key={index} fill={COLORS[index]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </motion.div>
                <motion.div
                    className="col-md-7"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.4 }}
                >
                    <div className="chart-card">
                        <h5>Department Performance</h5>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={deptData}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="department" tick={{ fontSize: 11 }} />
                                <YAxis />
                                <Tooltip />
                                <Legend />
                                <Bar dataKey="completed" fill="#27ae60" name="Completed" />
                                <Bar dataKey="ongoing" fill="#2563EB" name="Ongoing" />
                                <Bar dataKey="pending" fill="#f39c12" name="Pending" />
                                <Bar dataKey="delayed" fill="#e74c3c" name="Delayed" />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </motion.div>
            </div>

            {/* Weekly Trend */}
            {weeklyData.length > 0 && (
                <motion.div
                    className="row mb-4"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                >
                    <div className="col-12">
                        <div className="chart-card">
                            <h5>Weekly Progress Trend</h5>
                            <ResponsiveContainer width="100%" height={300}>
                                <LineChart data={weeklyData}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="week" label={{ value: 'Week', position: 'insideBottom', offset: -5 }} />
                                    <YAxis />
                                    <Tooltip />
                                    <Legend />
                                    <Line type="monotone" dataKey="completed" stroke="#27ae60" name="Completed" strokeWidth={2} />
                                    <Line type="monotone" dataKey="ongoing" stroke="#2563EB" name="Ongoing" strokeWidth={2} />
                                    <Line type="monotone" dataKey="pending" stroke="#f39c12" name="Pending" strokeWidth={2} />
                                    <Line type="monotone" dataKey="delayed" stroke="#e74c3c" name="Delayed" strokeWidth={2} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </motion.div>
            )}
        </div>
    );
};

export default Dashboard;
