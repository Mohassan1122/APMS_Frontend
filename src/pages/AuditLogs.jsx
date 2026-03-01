import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import { FiFilter, FiClock, FiChevronUp, FiChevronDown } from 'react-icons/fi';
import {
    useReactTable,
    getCoreRowModel,
    getSortedRowModel,
    flexRender,
} from '@tanstack/react-table';
import { SkeletonTable } from '../components/Skeletons';
import { motion } from 'framer-motion';

const AuditLogs = () => {
    const [page, setPage] = useState(1);
    const [filters, setFilters] = useState({ action: '', model_type: '' });
    const [expandedRow, setExpandedRow] = useState(null);

    const { data: logsData, isLoading: loading } = useQuery({
        queryKey: ['auditLogs', page, filters],
        queryFn: async () => {
            const params = { page, ...filters };
            Object.keys(params).forEach(k => !params[k] && delete params[k]);
            const res = await api.get('/audit-logs', { params });
            return res.data;
        },
        keepPreviousData: true,
    });

    const logs = logsData?.data || [];
    const pagination = logsData || {};

    const actionBadge = (action) => {
        const map = {
            created: 'success',
            updated: 'warning',
            deleted: 'danger',
            status_updated: 'info',
        };
        return <span className={`badge bg-${map[action] || 'secondary'}`}>{action}</span>;
    };

    const formatChanges = (log) => {
        if (!log.old_values && !log.new_values) return null;

        if (log.action === 'created') {
            const vals = log.new_values || {};
            return (
                <div className="small">
                    <strong>Created with:</strong>
                    <ul className="mb-0 ps-3">
                        {Object.entries(vals).slice(0, 8).map(([k, v]) => (
                            <li key={k}><code>{k}</code>: {String(v ?? '—')}</li>
                        ))}
                    </ul>
                </div>
            );
        }

        if (log.action === 'deleted') {
            return <div className="small text-muted">Record data was archived before deletion</div>;
        }

        const oldVals = log.old_values || {};
        const newVals = log.new_values || {};
        const changedKeys = Object.keys(newVals).filter(k =>
            JSON.stringify(oldVals[k]) !== JSON.stringify(newVals[k]) &&
            !['updated_at', 'created_at', 'id'].includes(k)
        );

        if (changedKeys.length === 0) return <span className="text-muted small">No field changes</span>;

        return (
            <div className="small">
                <table className="table table-sm table-borderless mb-0" style={{ fontSize: 12 }}>
                    <thead><tr><th>Field</th><th>Old</th><th>New</th></tr></thead>
                    <tbody>
                        {changedKeys.slice(0, 10).map(k => (
                            <tr key={k}>
                                <td><code>{k}</code></td>
                                <td className="text-danger">{String(oldVals[k] ?? '—')}</td>
                                <td className="text-success">{String(newVals[k] ?? '—')}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        );
    };

    const [sorting, setSorting] = useState([]);

    const columns = useMemo(() => [
        {
            accessorKey: 'created_at',
            header: 'Timestamp',
            cell: ({ row }) => (
                <div style={{ whiteSpace: 'nowrap', fontSize: 13 }}>
                    <FiClock className="me-1" />
                    {new Date(row.original.created_at).toLocaleString()}
                </div>
            )
        },
        {
            accessorFn: row => row.user?.name || 'System',
            id: 'user',
            header: 'User',
            cell: info => info.getValue()
        },
        {
            accessorKey: 'action',
            header: 'Action',
            cell: ({ row }) => actionBadge(row.original.action)
        },
        {
            accessorKey: 'model_type',
            header: 'Type',
            cell: ({ row }) => <code>{row.original.model_type}</code>
        },
        {
            accessorKey: 'model_id',
            header: 'ID',
            cell: ({ row }) => `#${row.original.model_id}`
        },
        {
            id: 'details',
            header: 'Details',
            enableSorting: false,
            cell: ({ row }) => {
                const log = row.original;
                const isExpanded = expandedRow === log.id;
                return (
                    <button
                        className="btn btn-sm btn-outline-secondary"
                        onClick={(e) => {
                            e.stopPropagation();
                            setExpandedRow(isExpanded ? null : log.id);
                        }}
                    >
                        {isExpanded ? '▲ Hide' : '▼ Show'}
                    </button>
                );
            }
        }
    ], [expandedRow]);

    const table = useReactTable({
        data: logs,
        columns,
        state: { sorting },
        onSortingChange: setSorting,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
    });

    return (
        <div>
            <div className="page-header">
                <h1>Audit Logs</h1>
                <p>Track all system changes and user actions</p>
            </div>

            {/* Filters */}
            <div className="row g-3 mb-4">
                <div className="col-md-3">
                    <select className="form-select" value={filters.action}
                        onChange={(e) => { setFilters({ ...filters, action: e.target.value }); setPage(1); }}>
                        <option value="">All Actions</option>
                        <option value="created">Created</option>
                        <option value="updated">Updated</option>
                        <option value="deleted">Deleted</option>
                        <option value="status_updated">Status Updated</option>
                    </select>
                </div>
                <div className="col-md-3">
                    <select className="form-select" value={filters.model_type}
                        onChange={(e) => { setFilters({ ...filters, model_type: e.target.value }); setPage(1); }}>
                        <option value="">All Types</option>
                        <option value="Activity">Activity</option>
                        <option value="Department">Department</option>
                        <option value="User">User</option>
                    </select>
                </div>
            </div>

            {/* Table */}
            <div className="data-table table-responsive">
                {loading ? (
                    <SkeletonTable rows={10} columns={6} />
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
                                <tr><td colSpan={columns.length} className="text-center py-4 text-muted">No audit logs found</td></tr>
                            ) : (
                                table.getRowModel().rows.map(row => {
                                    const log = row.original;
                                    const isExpanded = expandedRow === log.id;
                                    return (
                                        <React.Fragment key={row.id}>
                                            <motion.tr
                                                style={{ cursor: 'pointer' }}
                                                onClick={() => setExpandedRow(isExpanded ? null : log.id)}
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
                                            {isExpanded && (
                                                <tr key={`${row.id}-detail`}>
                                                    <td colSpan={columns.length} style={{ background: '#f8f9fa' }}>
                                                        <div className="p-2">
                                                            {formatChanges(log)}
                                                            {log.ip_address && (
                                                                <div className="text-muted small mt-1">IP: {log.ip_address}</div>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            )}
                                        </React.Fragment>
                                    );
                                })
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
        </div>
    );
};

export default AuditLogs;
