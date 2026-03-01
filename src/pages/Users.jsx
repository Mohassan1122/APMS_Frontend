import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { toast } from 'react-toastify';
import { FiPlus, FiEdit, FiTrash2, FiChevronUp, FiChevronDown } from 'react-icons/fi';
import { Modal, Button, Form } from 'react-bootstrap';
import { useState, useMemo } from 'react';
import React from 'react';
import {
    useReactTable,
    getCoreRowModel,
    getSortedRowModel,
    flexRender,
} from '@tanstack/react-table';
import { SkeletonTable } from '../components/Skeletons';
import { motion } from 'framer-motion';

const Users = () => {
    const queryClient = useQueryClient();
    const [showModal, setShowModal] = useState(false);
    const [editing, setEditing] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', role: 'focal_person', department_id: '', is_active: true });

    const { data: usersData, isLoading: loading } = useQuery({
        queryKey: ['users'],
        queryFn: async () => {
            const res = await api.get('/users');
            return res.data;
        }
    });
    const users = usersData?.data || [];

    const { data: departments = [] } = useQuery({
        queryKey: ['departments'],
        queryFn: async () => {
            const res = await api.get('/departments');
            return res.data;
        }
    });

    const handleCreate = () => {
        setEditing(null);
        setForm({ name: '', email: '', phone: '', password: '', role: 'focal_person', department_id: '', is_active: true });
        setShowModal(true);
    };

    const handleEdit = (u) => {
        setEditing(u);
        setForm({ name: u.name, email: u.email, phone: u.phone || '', password: '', role: u.role, department_id: u.department_id || '', is_active: u.is_active });
        setShowModal(true);
    };

    const userMutation = useMutation({
        mutationFn: async (data) => {
            if (editing) {
                return api.put(`/users/${editing.id}`, data);
            } else {
                return api.post('/users', data);
            }
        },
        onSuccess: () => {
            toast.success(editing ? 'User updated!' : 'User created!');
            queryClient.invalidateQueries(['users']);
            setShowModal(false);
        },
        onError: (err) => {
            toast.error(err.response?.data?.message || 'Error saving user');
        },
        onSettled: () => {
            setIsSubmitting(false);
        }
    });

    const deleteMutation = useMutation({
        mutationFn: async (id) => {
            return api.delete(`/users/${id}`);
        },
        onSuccess: () => {
            toast.success('User deleted!');
            queryClient.invalidateQueries(['users']);
        },
        onError: () => {
            toast.error('Error deleting user');
        }
    });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        const data = { ...form };
        if (!data.password) delete data.password;
        if (!data.department_id) delete data.department_id;
        userMutation.mutate(data);
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this user?')) return;
        deleteMutation.mutate(id);
    };

    const roleBadge = (role) => {
        const map = { super_admin: 'danger', admin: 'warning', focal_person: 'info', program_manager: 'primary', executive: 'success' };
        return <span className={`badge bg-${map[role] || 'secondary'}`}>{role.replace('_', ' ')}</span>;
    };

    const [sorting, setSorting] = useState([]);

    const columns = useMemo(() => [
        {
            accessorKey: 'name',
            header: 'Name',
            cell: ({ row }) => <strong>{row.original.name}</strong>
        },
        {
            accessorKey: 'email',
            header: 'Email',
            cell: info => info.getValue()
        },
        {
            accessorKey: 'role',
            header: 'Role',
            cell: ({ row }) => roleBadge(row.original.role)
        },
        {
            accessorFn: row => row.department?.name,
            id: 'department',
            header: 'Department',
            cell: info => info.getValue() || '-'
        },
        {
            accessorKey: 'is_active',
            header: 'Status',
            cell: ({ row }) => (
                <span className={`badge bg-${row.original.is_active ? 'success' : 'secondary'}`}>
                    {row.original.is_active ? 'Active' : 'Inactive'}
                </span>
            )
        },
        {
            id: 'actions',
            header: 'Actions',
            enableSorting: false,
            cell: ({ row }) => {
                const u = row.original;
                return (
                    <div>
                        <button className="btn btn-sm btn-outline-warning me-1" onClick={() => handleEdit(u)}><FiEdit /></button>
                        <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(u.id)}><FiTrash2 /></button>
                    </div>
                );
            }
        }
    ], []);

    const table = useReactTable({
        data: users,
        columns,
        state: { sorting },
        onSortingChange: setSorting,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
    });

    return (
        <div>
            <div className="page-header d-flex justify-content-between align-items-start">
                <div><h1>Users</h1><p>Manage system users and roles</p></div>
                <button className="btn btn-primary" onClick={handleCreate}><FiPlus className="me-1" /> New User</button>
            </div>

            <div className="data-table table-responsive">
                {loading ? (
                    <SkeletonTable rows={5} columns={6} />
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
                                <tr><td colSpan={columns.length} className="text-center py-4 text-muted">No users found</td></tr>
                            ) : (
                                table.getRowModel().rows.map(row => (
                                    <motion.tr
                                        key={row.id}
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.2 }}
                                    >
                                        {row.getVisibleCells().map(cell => (
                                            <td key={cell.id}>
                                                {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                            </td>
                                        ))}
                                    </motion.tr>
                                ))
                            )}
                        </tbody>
                    </table>
                )}
            </div>

            <Modal show={showModal} onHide={() => setShowModal(false)}>
                <Modal.Header closeButton><Modal.Title>{editing ? 'Edit User' : 'Create User'}</Modal.Title></Modal.Header>
                <Form onSubmit={handleSubmit}>
                    <Modal.Body>
                        <Form.Group className="mb-3"><Form.Label>Name *</Form.Label><Form.Control required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></Form.Group>
                        <Form.Group className="mb-3"><Form.Label>Email *</Form.Label><Form.Control type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></Form.Group>
                        <Form.Group className="mb-3"><Form.Label>Phone</Form.Label><Form.Control value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></Form.Group>
                        {editing && (
                            <Form.Group className="mb-3"><Form.Label>New Password (leave blank to keep)</Form.Label><Form.Control type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} /></Form.Group>
                        )}
                        <Form.Group className="mb-3"><Form.Label>Role *</Form.Label>
                            <Form.Select required value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
                                <option value="focal_person">Focal Person</option>
                                <option value="program_manager">Program Manager</option>
                                <option value="admin">Admin</option>
                                <option value="super_admin">Super Admin</option>
                                <option value="executive">Executive</option>
                            </Form.Select>
                        </Form.Group>
                        <Form.Group className="mb-3"><Form.Label>Department</Form.Label>
                            <Form.Select value={form.department_id} onChange={e => setForm({ ...form, department_id: e.target.value })}>
                                <option value="">None</option>
                                {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                            </Form.Select>
                        </Form.Group>
                        {editing && (
                            <Form.Check type="switch" label="Active" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
                        )}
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
        </div>
    );
};

export default Users;
