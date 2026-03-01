import { useAuth } from '../context/AuthContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { toast } from 'react-toastify';
import { FiPlus, FiEdit, FiTrash2, FiSearch, FiEye, FiChevronUp, FiChevronDown } from 'react-icons/fi';
import { Modal, Button, Form } from 'react-bootstrap';
import { useState, useMemo } from 'react';
import {
    useReactTable,
    getCoreRowModel,
    getSortedRowModel,
    flexRender,
} from '@tanstack/react-table';
import { SkeletonTable } from '../components/Skeletons';
import CommentsSection from '../components/CommentsSection';
import SubTasksList from '../components/SubTasksList';

const Activities = () => {
    const { user, isAdmin, isFocalPerson } = useAuth();
    const queryClient = useQueryClient();
    const [page, setPage] = useState(1);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [processingAction, setProcessingAction] = useState({ id: null, type: null });

    // Filters
    const [filters, setFilters] = useState({
        status: '', approval_status: '', department_id: '', search: '',
        month: '', quarter: '', start_date: '', end_date: ''
    });

    // Modal
    const [showModal, setShowModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [showStatusModal, setShowStatusModal] = useState(false);
    const [editing, setEditing] = useState(null);
    const [viewActivity, setViewActivity] = useState(null);
    const [form, setForm] = useState({
        title: '', description: '', week: '', start_date: '', end_date: '',
        department_id: '', responsible_person: '', means_of_verification: '',
        submission_requirement: '', status: 'pending', remarks: '',
    });
    const [statusForm, setStatusForm] = useState({ status: '', remarks: '' });
    const [statusFile, setStatusFile] = useState(null);

    const { data: focalPersons = [] } = useQuery({
        queryKey: ['focalPersons'],
        queryFn: async () => {
            const res = await api.get('/users', { params: { role: 'focal_person', per_page: 100 } });
            return res.data.data;
        },
        enabled: user?.role === 'admin' || user?.role === 'super_admin',
    });

    const { data: departments = [] } = useQuery({
        queryKey: ['departments'],
        queryFn: async () => {
            const res = await api.get('/departments');
            return res.data;
        }
    });

    const { data: activitiesData, isLoading: loading } = useQuery({
        queryKey: ['activities', page, filters],
        queryFn: async () => {
            const params = { page, ...filters };
            Object.keys(params).forEach(k => !params[k] && delete params[k]);
            const res = await api.get('/activities', { params });
            return res.data;
        },
        keepPreviousData: true,
    });

    const activities = activitiesData?.data || [];
    const pagination = activitiesData || {};

    const [sorting, setSorting] = useState([]);

    const columns = useMemo(() => [
        {
            accessorKey: 'week',
            header: 'Wk',
            cell: info => info.getValue() || '-'
        },
        {
            accessorKey: 'title',
            header: 'Activity',
            cell: ({ row }) => {
                const a = row.original;
                return (
                    <div>
                        <strong>{a.title}</strong>
                        {a.description && <div className="text-muted small mt-1" style={{ maxWidth: 400, whiteSpace: 'pre-wrap' }}>{a.description}</div>}
                    </div>
                );
            }
        },
        {
            accessorFn: row => row.department?.name,
            id: 'department',
            header: 'Department',
            cell: info => info.getValue() || '-'
        },
        {
            accessorKey: 'responsible_person',
            header: 'Responsible',
            cell: info => info.getValue() || '-'
        },
        {
            id: 'dateRange',
            header: 'Date Range',
            cell: ({ row }) => {
                const a = row.original;
                return (
                    <div style={{ whiteSpace: 'nowrap', fontSize: 13 }}>
                        {a.start_date?.split('T')[0]} <br /> {a.end_date?.split('T')[0]}
                    </div>
                );
            }
        },
        {
            accessorKey: 'approval_status',
            header: 'Appr. Status',
            cell: ({ row }) => {
                const a = row.original;
                return (
                    <div>
                        {a.approval_status === 'approved' && <span className="badge bg-success">Approved</span>}
                        {a.approval_status === 'pending' && <span className="badge bg-warning text-dark">Pending</span>}
                        {a.approval_status === 'rejected' && <span className="badge bg-danger">Rejected</span>}
                    </div>
                );
            }
        },
        {
            accessorKey: 'status',
            header: 'Progress',
            cell: ({ row }) => {
                const a = row.original;
                return <span className={`status-badge ${a.status}`}>{a.status}</span>;
            }
        },
        {
            id: 'actions',
            header: 'Actions',
            enableSorting: false,
            cell: ({ row }) => {
                const a = row.original;
                return (
                    <div className="d-flex gap-1">
                        <button className="btn btn-sm btn-outline-secondary" onClick={() => handleView(a)} title="View" disabled={processingAction.id === a.id}>
                            {processingAction.id === a.id && processingAction.type === 'view' ? <span className="spinner-border spinner-border-sm" /> : <FiEye />}
                        </button>
                        {(user?.role === 'focal_person' || user?.role === 'admin' || user?.role === 'super_admin') && a.approval_status === 'approved' && (
                            <button className="btn btn-sm btn-outline-primary" onClick={() => handleStatusUpdate(a)} title="Update Status" disabled={processingAction.id === a.id}>📝</button>
                        )}
                        {(user?.role === 'program_manager' || user?.role === 'admin' || user?.role === 'super_admin') && a.approval_status === 'pending' && (
                            <>
                                <button className="btn btn-sm btn-outline-success" onClick={() => handleApprove(a, 'approved')} title="Approve" disabled={processingAction.id === a.id}>
                                    {processingAction.id === a.id && processingAction.type === 'approved' ? <span className="spinner-border spinner-border-sm" /> : '✅'}
                                </button>
                                <button className="btn btn-sm btn-outline-danger" onClick={() => handleApprove(a, 'rejected')} title="Reject" disabled={processingAction.id === a.id}>
                                    {processingAction.id === a.id && processingAction.type === 'rejected' ? <span className="spinner-border spinner-border-sm" /> : '❌'}
                                </button>
                            </>
                        )}
                        {((a.approval_status !== 'approved' && user?.role === 'focal_person') || user?.role === 'admin' || user?.role === 'super_admin' || user?.role === 'program_manager') && (
                            <button className="btn btn-sm btn-outline-warning" onClick={() => handleEdit(a)} title="Edit Structure" disabled={processingAction.id === a.id}><FiEdit /></button>
                        )}
                        {(user?.role === 'admin' || user?.role === 'super_admin') && (
                            <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(a.id)} title="Delete" disabled={processingAction.id === a.id}>
                                {processingAction.id === a.id && processingAction.type === 'delete' ? <span className="spinner-border spinner-border-sm" /> : <FiTrash2 />}
                            </button>
                        )}
                    </div>
                );
            }
        }
    ], [processingAction, user]);

    const table = useReactTable({
        data: activities,
        columns,
        state: { sorting },
        onSortingChange: setSorting,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
    });

    const handleCreate = () => {
        setEditing(null);
        const isFP = user?.role === 'focal_person';
        setForm({
            title: '', description: '', week: '', start_date: '', end_date: '',
            department_id: isFP ? user.department_id : '',
            responsible_person: isFP ? user.name : '',
            means_of_verification: '',
            submission_requirement: '', status: 'pending', remarks: '',
        });
        setShowModal(true);
    };

    const handleEdit = (activity) => {
        setEditing(activity);
        setForm({
            title: activity.title,
            description: activity.description || '',
            week: activity.week || '',
            start_date: activity.start_date?.split('T')[0] || '',
            end_date: activity.end_date?.split('T')[0] || '',
            department_id: activity.department_id,
            responsible_person: activity.responsible_person || '',
            means_of_verification: activity.means_of_verification || '',
            submission_requirement: activity.submission_requirement || '',
            status: activity.status,
            remarks: activity.remarks || '',
        });
        setShowModal(true);
    };

    const handleView = async (activity) => {
        setProcessingAction({ id: activity.id, type: 'view' });
        try {
            const res = await api.get(`/activities/${activity.id}`);
            setViewActivity(res.data);
            setShowViewModal(true);
        } catch (err) { console.error(err); }
        finally { setProcessingAction({ id: null, type: null }); }
    };

    const handleStatusUpdate = (activity) => {
        setEditing(activity);
        setStatusForm({ status: activity.status, remarks: '' });
        setStatusFile(null);
        setShowStatusModal(true);
    };

    const activityMutation = useMutation({
        mutationFn: async (newData) => {
            if (editing) {
                return api.put(`/activities/${editing.id}`, newData);
            } else {
                return api.post('/activities', newData);
            }
        },
        onSuccess: () => {
            toast.success(editing ? 'Activity updated!' : 'Activity created!');
            queryClient.invalidateQueries(['activities']);
            queryClient.invalidateQueries(['dashboard']);
            setShowModal(false);
        },
        onError: (err) => {
            toast.error(err.response?.data?.message || 'Error saving activity');
        },
        onSettled: () => {
            setIsSubmitting(false);
        }
    });

    const statusMutation = useMutation({
        mutationFn: async (formData) => {
            const config = formData instanceof FormData ? {
                headers: { 'Content-Type': 'multipart/form-data' },
                params: { _method: 'PUT' },
            } : {};
            return api.post(`/activities/${editing.id}/status`, formData, config); // Use post to spoof PUT for multipart
        },
        onSuccess: () => {
            toast.success('Status updated!');
            queryClient.invalidateQueries(['activities']);
            queryClient.invalidateQueries(['dashboard']);
            setShowStatusModal(false);
        },
        onError: (err) => {
            toast.error(err.response?.data?.message || 'Error updating status');
        },
        onSettled: () => {
            setIsSubmitting(false);
        }
    });

    const approvalMutation = useMutation({
        mutationFn: async ({ id, status }) => {
            setProcessingAction({ id, type: status });
            return api.put(`/activities/${id}/approval`, { status, remarks: `Activity has been ${status}.` });
        },
        onSuccess: (data, variables) => {
            toast.success(`Activity ${variables.status}!`);
            queryClient.invalidateQueries(['activities']);
            queryClient.invalidateQueries(['dashboard']);
        },
        onError: (err) => {
            toast.error(err.response?.data?.message || 'Error updating approval status');
        },
        onSettled: () => {
            setProcessingAction({ id: null, type: null });
        }
    });

    const deleteMutation = useMutation({
        mutationFn: async (id) => {
            setProcessingAction({ id, type: 'delete' });
            return api.delete(`/activities/${id}`);
        },
        onSuccess: () => {
            toast.success('Activity deleted!');
            queryClient.invalidateQueries(['activities']);
            queryClient.invalidateQueries(['dashboard']);
        },
        onError: (err) => {
            toast.error('Error deleting activity');
        },
        onSettled: () => {
            setProcessingAction({ id: null, type: null });
        }
    });


    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        activityMutation.mutate(form);
    };

    const handleStatusSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        if (statusFile) {
            const formData = new FormData();
            formData.append('status', statusForm.status);
            formData.append('remarks', statusForm.remarks || '');
            formData.append('attachment', statusFile);
            statusMutation.mutate(formData);
        } else {
            statusMutation.mutate(statusForm);
        }
    };

    const handleApprove = async (activity, status) => {
        if (!window.confirm(`Are you sure you want to mark this activity as ${status}?`)) return;
        approvalMutation.mutate({ id: activity.id, status });
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this activity?')) return;
        deleteMutation.mutate(id);
    };

    return (
        <div>
            <div className="page-header d-flex justify-content-between align-items-start">
                <div>
                    <h1>Activities</h1>
                    <p>Manage and track health program activities</p>
                </div>
                {/* Everyone except Executive can trigger New Activity flow */}
                {user?.role !== 'executive' && (
                    <button className="btn btn-primary" onClick={handleCreate}>
                        <FiPlus className="me-1" /> {(user?.role === 'admin' || user?.role === 'super_admin' || user?.role === 'program_manager') ? 'New Activity' : 'Propose Activity'}
                    </button>
                )}
            </div>

            {/* Filters Row 1: Search & Core Status */}
            <div className="row g-2 mb-3">
                <div className="col-md-4">
                    <div className="input-group input-group-sm">
                        <span className="input-group-text"><FiSearch /></span>
                        <input
                            type="text"
                            className="form-control"
                            placeholder="Search activities..."
                            value={filters.search}
                            onChange={(e) => { setFilters({ ...filters, search: e.target.value }); setPage(1); }}
                        />
                    </div>
                </div>
                <div className="col-md-2">
                    <select className="form-select form-select-sm" value={filters.approval_status}
                        onChange={(e) => { setFilters({ ...filters, approval_status: e.target.value }); setPage(1); }}>
                        <option value="">All Approvals</option>
                        <option value="pending">Pending</option>
                        <option value="approved">Approved</option>
                        <option value="rejected">Rejected</option>
                    </select>
                </div>
                <div className="col-md-2">
                    <select className="form-select form-select-sm" value={filters.status}
                        onChange={(e) => { setFilters({ ...filters, status: e.target.value }); setPage(1); }}>
                        <option value="">All Statuses</option>
                        <option value="pending">Pending</option>
                        <option value="ongoing">Ongoing</option>
                        <option value="completed">Completed</option>
                        <option value="delayed">Delayed</option>
                    </select>
                </div>
                <div className="col-md-4">
                    <select className="form-select form-select-sm" value={filters.department_id}
                        onChange={(e) => { setFilters({ ...filters, department_id: e.target.value }); setPage(1); }}>
                        <option value="">All Departments</option>
                        {departments.map(d => (
                            <option key={d.id} value={d.id}>{d.name}</option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Filters Row 2: Advanced Chronological */}
            <div className="row g-2 mb-4 bg-light p-2 rounded border">
                <div className="col-md-3">
                    <select className="form-select form-select-sm" value={filters.month}
                        onChange={(e) => { setFilters({ ...filters, month: e.target.value, quarter: '' }); setPage(1); }}>
                        <option value="">All Months</option>
                        {Array.from({ length: 12 }, (_, i) => (
                            <option key={i + 1} value={i + 1}>{new Date(0, i).toLocaleString('default', { month: 'long' })}</option>
                        ))}
                    </select>
                </div>
                <div className="col-md-3">
                    <select className="form-select form-select-sm" value={filters.quarter}
                        onChange={(e) => { setFilters({ ...filters, quarter: e.target.value, month: '' }); setPage(1); }}>
                        <option value="">All Quarters</option>
                        <option value="1">Q1 (Jan - Mar)</option>
                        <option value="2">Q2 (Apr - Jun)</option>
                        <option value="3">Q3 (Jul - Sep)</option>
                        <option value="4">Q4 (Oct - Dec)</option>
                    </select>
                </div>
                <div className="col-md-3">
                    <input type="date" className="form-control form-control-sm" placeholder="Start Date"
                        value={filters.start_date}
                        onChange={(e) => { setFilters({ ...filters, start_date: e.target.value }); setPage(1); }}
                    />
                </div>
                <div className="col-md-3">
                    <input type="date" className="form-control form-control-sm" placeholder="End Date"
                        value={filters.end_date}
                        onChange={(e) => { setFilters({ ...filters, end_date: e.target.value }); setPage(1); }}
                    />
                </div>
            </div>

            {/* Table */}
            <div className="data-table table-responsive">
                {loading ? (
                    <SkeletonTable rows={10} columns={8} />
                ) : (
                    <table className="table">
                        <thead>
                            {table.getHeaderGroups().map(headerGroup => (
                                <tr key={headerGroup.id}>
                                    {headerGroup.headers.map(header => (
                                        <th key={header.id} onClick={header.column.getToggleSortingHandler()} style={{ cursor: header.column.getCanSort() ? 'pointer' : 'default' }}>
                                            {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                                            {{
                                                asc: <FiChevronUp className="ms-1 d-inline" />,
                                                desc: <FiChevronDown className="ms-1 d-inline" />
                                            }[header.column.getIsSorted()] ?? null}
                                        </th>
                                    ))}
                                </tr>
                            ))}
                        </thead>
                        <tbody>
                            {table.getRowModel().rows.length === 0 ? (
                                <tr><td colSpan={columns.length} className="text-center py-4 text-muted">No activities found</td></tr>
                            ) : (
                                table.getRowModel().rows.map(row => (
                                    <tr key={row.id}>
                                        {row.getVisibleCells().map(cell => (
                                            <td key={cell.id}>
                                                {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                            </td>
                                        ))}
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                )}
            </div>

            {/* Pagination */}
            {pagination.last_page > 1 && (
                <div className="d-flex justify-content-center mt-3">
                    <nav>
                        <ul className="pagination">
                            {Array.from({ length: pagination.last_page }, (_, i) => (
                                <li key={i} className={`page-item ${page === i + 1 ? 'active' : ''}`}>
                                    <button className="page-link" onClick={() => setPage(i + 1)}>{i + 1}</button>
                                </li>
                            ))}
                        </ul>
                    </nav>
                </div>
            )}

            {/* Create/Edit Modal */}
            <Modal show={showModal} onHide={() => setShowModal(false)} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>{editing ? 'Edit Activity' : 'Create Activity'}</Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleSubmit}>
                    <Modal.Body>
                        <div className="row g-3">
                            <div className="col-md-8">
                                <Form.Group>
                                    <Form.Label>Title *</Form.Label>
                                    <Form.Control required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                                </Form.Group>
                            </div>
                            <div className="col-md-4">
                                <Form.Group>
                                    <Form.Label>Week</Form.Label>
                                    <Form.Control type="number" min="1" max="52" value={form.week} onChange={(e) => setForm({ ...form, week: e.target.value })} />
                                </Form.Group>
                            </div>
                            <div className="col-12">
                                <Form.Group>
                                    <Form.Label>Description</Form.Label>
                                    <Form.Control as="textarea" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                                </Form.Group>
                            </div>
                            <div className="col-md-6">
                                <Form.Group>
                                    <Form.Label>Start Date *</Form.Label>
                                    <Form.Control type="date" required value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
                                </Form.Group>
                            </div>
                            <div className="col-md-6">
                                <Form.Group>
                                    <Form.Label>End Date *</Form.Label>
                                    <Form.Control type="date" required value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
                                </Form.Group>
                            </div>
                            <div className="col-md-6">
                                <Form.Group>
                                    <Form.Label>Department *</Form.Label>
                                    <Form.Select required value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value })} disabled={user?.role === 'focal_person'}>
                                        <option value="">Select...</option>
                                        {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                                    </Form.Select>
                                </Form.Group>
                            </div>
                            <div className="col-md-6">
                                <Form.Group>
                                    <Form.Label>Responsible Person / Team</Form.Label>
                                    {(user?.role === 'admin' || user?.role === 'super_admin') ? (
                                        <Form.Select value={form.responsible_person} onChange={(e) => setForm({ ...form, responsible_person: e.target.value })}>
                                            <option value="">Select Focal Person...</option>
                                            {focalPersons.map(fp => <option key={fp.id} value={fp.name}>{fp.name}</option>)}
                                        </Form.Select>
                                    ) : (
                                        <Form.Control value={form.responsible_person} onChange={(e) => setForm({ ...form, responsible_person: e.target.value })} disabled={user?.role === 'focal_person'} />
                                    )}
                                </Form.Group>
                            </div>
                            <div className="col-md-6">
                                <Form.Group>
                                    <Form.Label>Means of Verification</Form.Label>
                                    <Form.Control value={form.means_of_verification} onChange={(e) => setForm({ ...form, means_of_verification: e.target.value })} />
                                </Form.Group>
                            </div>
                            <div className="col-md-6">
                                <Form.Group>
                                    <Form.Label>Submission Requirement</Form.Label>
                                    <Form.Control value={form.submission_requirement} onChange={(e) => setForm({ ...form, submission_requirement: e.target.value })} />
                                </Form.Group>
                            </div>
                            <div className="col-12">
                                <Form.Group>
                                    <Form.Label>Remarks</Form.Label>
                                    <Form.Control as="textarea" rows={2} value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} />
                                </Form.Group>
                            </div>
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowModal(false)} disabled={isSubmitting}>Cancel</Button>
                        <Button variant="primary" type="submit" disabled={isSubmitting}>
                            {isSubmitting ? (
                                <>
                                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                    {editing ? 'Updating...' : 'Creating...'}
                                </>
                            ) : (
                                editing ? 'Update' : 'Create'
                            )}
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>

            {/* Status Update Modal */}
            <Modal show={showStatusModal} onHide={() => setShowStatusModal(false)}>
                <Modal.Header closeButton>
                    <Modal.Title>Update Status: {editing?.title}</Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleStatusSubmit}>
                    <Modal.Body>
                        <Form.Group className="mb-3">
                            <Form.Label>Status *</Form.Label>
                            <Form.Select required value={statusForm.status} onChange={(e) => setStatusForm({ ...statusForm, status: e.target.value })}>
                                <option value="pending">Pending</option>
                                <option value="ongoing">Ongoing</option>
                                <option value="completed">Completed</option>
                            </Form.Select>
                        </Form.Group>
                        <Form.Group>
                            <Form.Label>Remarks</Form.Label>
                            <Form.Control as="textarea" rows={3} value={statusForm.remarks} onChange={(e) => setStatusForm({ ...statusForm, remarks: e.target.value })} placeholder="Add update remarks..." />
                        </Form.Group>
                        <Form.Group className="mt-3">
                            <Form.Label>Attachment (optional)</Form.Label>
                            <Form.Control type="file" onChange={(e) => setStatusFile(e.target.files[0])} accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.xlsx,.xls,.csv" />
                            <Form.Text className="text-muted">Max 10MB. Supported: PDF, Word, Images, Excel</Form.Text>
                        </Form.Group>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowStatusModal(false)} disabled={isSubmitting}>Cancel</Button>
                        <Button variant="primary" type="submit" disabled={isSubmitting}>
                            {isSubmitting ? (
                                <>
                                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                    Updating Status...
                                </>
                            ) : (
                                'Update Status'
                            )}
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>

            {/* View Modal */}
            <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>Activity Details</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {viewActivity && (
                        <div>
                            <h5>{viewActivity.title}</h5>
                            <p className="text-muted">{viewActivity.description}</p>
                            <div className="row g-3 mb-3">
                                <div className="col-md-4"><strong>Week:</strong> {viewActivity.week || '-'}</div>
                                <div className="col-md-4"><strong>Status:</strong> <span className={`status-badge ${viewActivity.status}`}>{viewActivity.status}</span></div>
                                <div className="col-md-4">
                                    <strong>Appr. Status:</strong>{' '}
                                    {viewActivity.approval_status === 'approved' && <span className="badge bg-success">Approved</span>}
                                    {viewActivity.approval_status === 'pending' && <span className="badge bg-warning text-dark">Pending</span>}
                                    {viewActivity.approval_status === 'rejected' && <span className="badge bg-danger">Rejected</span>}
                                </div>
                                <div className="col-md-4"><strong>Department:</strong> {viewActivity.department?.name}</div>
                                <div className="col-md-4"><strong>Responsible:</strong> {viewActivity.responsible_person || '-'}</div>
                                <div className="col-md-4"><strong>Created by:</strong> {viewActivity.creator?.name}</div>
                                <div className="col-md-6"><strong>Start Date:</strong> {viewActivity.start_date?.split('T')[0]}</div>
                                <div className="col-md-6"><strong>End Date:</strong> {viewActivity.end_date?.split('T')[0]}</div>
                                <div className="col-md-6"><strong>Verification:</strong> {viewActivity.means_of_verification || '-'}</div>
                                <div className="col-md-6"><strong>Submission Req:</strong> {viewActivity.submission_requirement || '-'}</div>
                                {viewActivity.remarks && <div className="col-12"><strong>Remarks:</strong> {viewActivity.remarks}</div>}
                            </div>
                            {viewActivity.updates && viewActivity.updates.length > 0 && (
                                <>
                                    <h6 className="mt-4">Update History</h6>
                                    <div className="list-group">
                                        {viewActivity.updates.map((u) => (
                                            <div key={u.id} className="list-group-item">
                                                <div className="d-flex justify-content-between">
                                                    <strong>{u.updater?.name}</strong>
                                                    <small className="text-muted">{new Date(u.created_at).toLocaleString()}</small>
                                                </div>
                                                <span className={`status-badge ${u.status} me-2`}>{u.status}</span>
                                                {u.remarks && <span className="text-muted">{u.remarks}</span>}
                                                {u.attachment && (
                                                    <div className="mt-1">
                                                        <a href={`${import.meta.env.VITE_API_URL?.replace('/api', '')}/storage/${u.attachment}`} target="_blank" rel="noreferrer" className="btn btn-sm btn-outline-primary">
                                                            📎 View Attachment
                                                        </a>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </>
                            )}

                            {/* Subtasks Section */}
                            <SubTasksList activityId={viewActivity.id} isEditable={user?.role === 'focal_person' || user?.role === 'admin' || user?.role === 'super_admin'} />

                            {/* Comments Section integrated into the Details View */}
                            <CommentsSection activityId={viewActivity.id} />
                        </div>
                    )}
                </Modal.Body>
            </Modal>
        </div >
    );
};

export default Activities;
