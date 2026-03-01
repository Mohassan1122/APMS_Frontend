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

const Departments = () => {
    const queryClient = useQueryClient();
    const [showModal, setShowModal] = useState(false);
    const [editing, setEditing] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [form, setForm] = useState({ name: '', description: '' });

    const { data: departments = [], isLoading: loading } = useQuery({
        queryKey: ['departments'],
        queryFn: async () => {
            const res = await api.get('/departments');
            return res.data;
        }
    });

    const handleCreate = () => { setEditing(null); setForm({ name: '', description: '' }); setShowModal(true); };

    const handleEdit = (d) => { setEditing(d); setForm({ name: d.name, description: d.description || '' }); setShowModal(true); };

    const departmentMutation = useMutation({
        mutationFn: async (data) => {
            if (editing) {
                return api.put(`/departments/${editing.id}`, data);
            } else {
                return api.post('/departments', data);
            }
        },
        onSuccess: () => {
            toast.success(editing ? 'Department updated!' : 'Department created!');
            queryClient.invalidateQueries(['departments']);
            setShowModal(false);
        },
        onError: (err) => {
            toast.error(err.response?.data?.message || 'Error saving department');
        },
        onSettled: () => {
            setIsSubmitting(false);
        }
    });

    const deleteMutation = useMutation({
        mutationFn: async (id) => {
            return api.delete(`/departments/${id}`);
        },
        onSuccess: () => {
            toast.success('Department deleted!');
            queryClient.invalidateQueries(['departments']);
        },
        onError: () => {
            toast.error('Error deleting department');
        }
    });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        departmentMutation.mutate(form);
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this department?')) return;
        deleteMutation.mutate(id);
    };

    const [sorting, setSorting] = useState([]);

    const columns = useMemo(() => [
        {
            accessorKey: 'name',
            header: 'Name',
            cell: ({ row }) => <strong>{row.original.name}</strong>
        },
        {
            accessorKey: 'description',
            header: 'Description',
            cell: info => info.getValue() || '-'
        },
        {
            accessorKey: 'activities_count',
            header: 'Activities',
            cell: ({ row }) => <span className="badge bg-primary">{row.original.activities_count ?? 0}</span>
        },
        {
            accessorKey: 'users_count',
            header: 'Users',
            cell: ({ row }) => <span className="badge bg-secondary">{row.original.users_count ?? 0}</span>
        },
        {
            id: 'actions',
            header: 'Actions',
            enableSorting: false,
            cell: ({ row }) => {
                const d = row.original;
                return (
                    <div>
                        <button className="btn btn-sm btn-outline-warning me-1" onClick={() => handleEdit(d)}><FiEdit /></button>
                        <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(d.id)}><FiTrash2 /></button>
                    </div>
                );
            }
        }
    ], []);

    const table = useReactTable({
        data: departments,
        columns,
        state: { sorting },
        onSortingChange: setSorting,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
    });

    return (
        <div>
            <div className="page-header d-flex justify-content-between align-items-start">
                <div><h1>Departments</h1><p>Manage departments and organizational units</p></div>
                <button className="btn btn-primary" onClick={handleCreate}><FiPlus className="me-1" /> New Department</button>
            </div>

            <div className="data-table table-responsive">
                {loading ? (
                    <SkeletonTable rows={5} columns={5} />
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
                                <tr><td colSpan={columns.length} className="text-center py-4 text-muted">No departments found</td></tr>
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
                <Modal.Header closeButton><Modal.Title>{editing ? 'Edit Department' : 'Create Department'}</Modal.Title></Modal.Header>
                <Form onSubmit={handleSubmit}>
                    <Modal.Body>
                        <Form.Group className="mb-3"><Form.Label>Name *</Form.Label><Form.Control required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></Form.Group>
                        <Form.Group><Form.Label>Description</Form.Label><Form.Control as="textarea" rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></Form.Group>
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

export default Departments;
