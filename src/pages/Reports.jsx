import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import { DateRangePicker } from 'react-date-range';
import 'react-date-range/dist/styles.css'; // main style file
import 'react-date-range/dist/theme/default.css'; // theme css file
import { format } from 'date-fns';
import { FiDownload, FiFilter, FiBarChart2, FiPieChart } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';

const Reports = () => {
    const { user } = useAuth();
    const [dateRange, setDateRange] = useState([
        {
            startDate: new Date(new Date().setMonth(new Date().getMonth() - 1)),
            endDate: new Date(),
            key: 'selection'
        }
    ]);
    const [showDatePicker, setShowDatePicker] = useState(false);

    const [filters, setFilters] = useState({
        department_id: '',
        status: '',
        approval_status: '',
        person: ''
    });

    const { data: departments = [] } = useQuery({
        queryKey: ['departments'],
        queryFn: async () => {
            const res = await api.get('/departments');
            return res.data;
        }
    });

    const fetchReportData = async (formatType = 'json') => {
        try {
            const params = {
                ...filters,
                start_date: format(dateRange[0].startDate, 'yyyy-MM-dd'),
                end_date: format(dateRange[0].endDate, 'yyyy-MM-dd'),
                format: formatType
            };

            // Remove empty params
            Object.keys(params).forEach(k => !params[k] && delete params[k]);

            if (formatType === 'csv') {
                const response = await api.get('/reports', { params, responseType: 'blob' });
                // Create blob link to download
                const url = window.URL.createObjectURL(new Blob([response.data]));
                const link = document.createElement('a');
                link.href = url;
                link.setAttribute('download', `activities_report_${format(new Date(), 'yyyy-MM-dd')}.csv`);
                document.body.appendChild(link);
                link.click();
                link.parentNode.removeChild(link);
                toast.success('Report downloaded successfully!');
                return null;
            } else {
                const res = await api.get('/reports', { params });
                return res.data;
            }
        } catch (error) {
            toast.error('Error generating report');
            return null;
        }
    };

    const { data: reportData, isLoading, refetch } = useQuery({
        queryKey: ['reports', filters, dateRange],
        queryFn: () => fetchReportData('json'),
        keepPreviousData: true
    });

    const handleDownload = () => {
        fetchReportData('csv');
    };

    return (
        <div>
            <div className="page-header mb-4 d-flex justify-content-between align-items-center">
                <div>
                    <h1>Custom Reports</h1>
                    <p className="text-muted mb-0">Generate and export activity data</p>
                </div>
                <button className="btn btn-success d-flex align-items-center gap-2" onClick={handleDownload}>
                    <FiDownload /> Export CSV
                </button>
            </div>

            <div className="row mb-4">
                <div className="col-lg-3">
                    <div className="card shadow-sm border-0 h-100">
                        <div className="card-header bg-white border-0 pt-3 pb-0">
                            <h6 className="mb-0 d-flex align-items-center gap-2"><FiFilter /> Filters</h6>
                        </div>
                        <div className="card-body">
                            <div className="mb-3">
                                <label className="form-label text-muted small fw-bold">Date Range</label>
                                <div className="position-relative">
                                    <input
                                        type="text"
                                        className="form-control cursor-pointer"
                                        readOnly
                                        value={`${format(dateRange[0].startDate, 'MMM d, yyyy')} - ${format(dateRange[0].endDate, 'MMM d, yyyy')}`}
                                        onClick={() => setShowDatePicker(!showDatePicker)}
                                    />
                                    {showDatePicker && (
                                        <div className="position-absolute z-3 shadow mt-1 bg-white rounded">
                                            <div className="d-flex justify-content-end p-2 border-bottom">
                                                <button className="btn btn-sm btn-light" onClick={() => setShowDatePicker(false)}>Close</button>
                                            </div>
                                            <DateRangePicker
                                                onChange={item => setDateRange([item.selection])}
                                                showSelectionPreview={true}
                                                moveRangeOnFirstSelection={false}
                                                months={1}
                                                ranges={dateRange}
                                                direction="horizontal"
                                            />
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="mb-3">
                                <label className="form-label text-muted small fw-bold">Department</label>
                                <select
                                    className="form-select"
                                    value={filters.department_id}
                                    onChange={(e) => setFilters({ ...filters, department_id: e.target.value })}
                                >
                                    <option value="">All Departments</option>
                                    {departments.map(d => (
                                        <option key={d.id} value={d.id}>{d.name}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="mb-3">
                                <label className="form-label text-muted small fw-bold">Progress Status</label>
                                <select
                                    className="form-select"
                                    value={filters.status}
                                    onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                                >
                                    <option value="">All Progress Statuses</option>
                                    <option value="pending">Pending</option>
                                    <option value="ongoing">Ongoing</option>
                                    <option value="completed">Completed</option>
                                    <option value="delayed">Delayed</option>
                                </select>
                            </div>

                            <div className="mb-3">
                                <label className="form-label text-muted small fw-bold">Approval Status</label>
                                <select
                                    className="form-select"
                                    value={filters.approval_status}
                                    onChange={(e) => setFilters({ ...filters, approval_status: e.target.value })}
                                >
                                    <option value="">All Approval Statuses</option>
                                    <option value="pending">Pending</option>
                                    <option value="approved">Approved</option>
                                    <option value="rejected">Rejected</option>
                                </select>
                            </div>

                            <div className="mb-3">
                                <label className="form-label text-muted small fw-bold">Responsible Person</label>
                                <input
                                    type="text"
                                    className="form-control"
                                    placeholder="Search name..."
                                    value={filters.person}
                                    onChange={(e) => setFilters({ ...filters, person: e.target.value })}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                <div className="col-lg-9">
                    {isLoading ? (
                        <div className="card shadow-sm border-0 p-5 text-center">
                            <span className="spinner-border text-primary" /> Loading report data...
                        </div>
                    ) : reportData ? (
                        <div className="row g-4">
                            {/* Summary Cards */}
                            <div className="col-md-4">
                                <div className="card border-0 shadow-sm bg-primary text-white h-100">
                                    <div className="card-body">
                                        <h6 className="card-title text-white-50">Total Activities</h6>
                                        <h2 className="display-5 mb-0 fw-bold">{reportData.summary.total}</h2>
                                    </div>
                                </div>
                            </div>
                            <div className="col-md-4">
                                <div className="card border-0 shadow-sm bg-success text-white h-100">
                                    <div className="card-body">
                                        <h6 className="card-title text-white-50">Completion Rate</h6>
                                        <h2 className="display-5 mb-0 fw-bold">{reportData.summary.completion_rate}%</h2>
                                    </div>
                                </div>
                            </div>
                            <div className="col-md-4">
                                <div className="card border-0 shadow-sm bg-warning text-dark h-100">
                                    <div className="card-body">
                                        <h6 className="card-title text-dark-50">Pending / Ongoing</h6>
                                        <h2 className="display-5 mb-0 fw-bold">
                                            {(reportData.summary.by_status.pending || 0) + (reportData.summary.by_status.ongoing || 0)}
                                        </h2>
                                    </div>
                                </div>
                            </div>

                            {/* Detailed Tables */}
                            <div className="col-12">
                                <div className="card border-0 shadow-sm">
                                    <div className="card-header bg-white border-0 pt-3 pb-0">
                                        <h6 className="mb-0">Activities Overview</h6>
                                    </div>
                                    <div className="card-body">
                                        <div className="table-responsive">
                                            <table className="table table-hover align-middle">
                                                <thead className="table-light">
                                                    <tr>
                                                        <th>Activity</th>
                                                        <th>Department</th>
                                                        <th>Responsible</th>
                                                        <th>Dates</th>
                                                        <th>Status</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {reportData.data.length === 0 ? (
                                                        <tr>
                                                            <td colSpan="5" className="text-center py-4 text-muted">No activities found matching criteria</td>
                                                        </tr>
                                                    ) : (
                                                        reportData.data.slice(0, 10).map((activity) => (
                                                            <tr key={activity.id}>
                                                                <td>
                                                                    <div className="fw-bold">{activity.title}</div>
                                                                    <div className="small text-muted text-truncate" style={{ maxWidth: '250px' }}>{activity.description}</div>
                                                                </td>
                                                                <td>{activity.department?.name || '-'}</td>
                                                                <td>{activity.responsible_person || '-'}</td>
                                                                <td>
                                                                    <div className="small">{activity.start_date?.split('T')[0]} -</div>
                                                                    <div className="small">{activity.end_date?.split('T')[0]}</div>
                                                                </td>
                                                                <td>
                                                                    <span className={`status-badge ${activity.status}`}>{activity.status}</span>
                                                                </td>
                                                            </tr>
                                                        ))
                                                    )}
                                                </tbody>
                                            </table>
                                            {reportData.data.length > 10 && (
                                                <div className="text-center mt-3">
                                                    <span className="text-muted small">Showing 10 of {reportData.data.length} activities. Export CSV for full details.</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : null}
                </div>
            </div>
        </div>
    );
};

export default Reports;
