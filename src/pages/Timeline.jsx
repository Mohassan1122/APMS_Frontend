import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import { SkeletonCard } from '../components/Skeletons';

/* ------- Constants ------- */
const STATUS_COLORS = {
    completed: '#27ae60',
    ongoing: '#2563EB',
    pending: '#f59e0b',
    delayed: '#e74c3c',
};
const STATUS_LABELS = { completed: 'Completed', ongoing: 'Ongoing', pending: 'Pending', delayed: 'Delayed' };
const VIEW_MODES = ['Week', 'Month', 'Quarter'];
const ROW_HEIGHT = 44;
const LABEL_WIDTH = 200;
const PX_PER_DAY = 18;

/* ------- Helpers ------- */
function daysBetween(a, b) {
    return Math.round((new Date(b) - new Date(a)) / 86400000);
}

function buildRange(tasks, viewMode) {
    const dates = tasks.flatMap(t => [new Date(t.start), new Date(t.end)]);
    let minDate = new Date(Math.min(...dates));
    let maxDate = new Date(Math.max(...dates));
    if (viewMode === 'Week') {
        minDate.setDate(minDate.getDate() - 3);
        maxDate.setDate(maxDate.getDate() + 7);
    } else if (viewMode === 'Month') {
        minDate = new Date(minDate.getFullYear(), minDate.getMonth(), 1);
        maxDate = new Date(maxDate.getFullYear(), maxDate.getMonth() + 1, 1);
    } else {
        minDate = new Date(minDate.getFullYear(), Math.floor(minDate.getMonth() / 3) * 3, 1);
        maxDate = new Date(maxDate.getFullYear(), Math.floor(maxDate.getMonth() / 3) * 3 + 3, 1);
    }
    return { start: minDate, end: maxDate, totalDays: daysBetween(minDate, maxDate) };
}

function buildColumns(start, end, viewMode) {
    const cols = [];
    const cur = new Date(start);
    while (cur < end) {
        if (viewMode === 'Week') {
            cols.push({ label: cur.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), days: 1 });
            cur.setDate(cur.getDate() + 1);
        } else if (viewMode === 'Month') {
            const daysInMonth = new Date(cur.getFullYear(), cur.getMonth() + 1, 0).getDate();
            cols.push({ label: cur.toLocaleString('en-US', { month: 'short', year: 'numeric' }), days: daysInMonth });
            cur.setMonth(cur.getMonth() + 1, 1);
        } else {
            const q = Math.floor(cur.getMonth() / 3);
            const qStart = new Date(cur.getFullYear(), q * 3, 1);
            const qEnd = new Date(cur.getFullYear(), q * 3 + 3, 0);
            cols.push({ label: `Q${q + 1} ${cur.getFullYear()}`, days: daysBetween(qStart, qEnd) + 1 });
            cur.setMonth(q * 3 + 3, 1);
        }
    }
    return cols;
}

/* ------- GanttChart ------- */
const GanttChart = ({ tasks, viewMode }) => {
    const [tooltip, setTooltip] = useState(null);
    const { start, end, totalDays } = buildRange(tasks, viewMode);
    const columns = buildColumns(start, end, viewMode);
    const totalWidth = totalDays * PX_PER_DAY;

    const todayOffset = Math.max(0, daysBetween(start, new Date()));
    const todayLeft = totalDays > 0 ? (todayOffset / totalDays) * 100 : null;

    return (
        <div className="gantt-scroll-container">
            <div style={{ minWidth: LABEL_WIDTH + totalWidth + 'px' }}>

                {/* Header */}
                <div style={{ display: 'flex', borderBottom: '2px solid #e2e8f0', background: '#f8fafc' }}>
                    <div style={{ width: LABEL_WIDTH, minWidth: LABEL_WIDTH, flexShrink: 0, padding: '10px 16px', fontWeight: 700, fontSize: 13, color: '#374151', borderRight: '1px solid #e2e8f0' }}>
                        Activity
                    </div>
                    <div style={{ flex: 1, display: 'flex' }}>
                        {columns.map((col, i) => (
                            <div key={i} style={{ width: col.days * PX_PER_DAY, minWidth: col.days * PX_PER_DAY, flexShrink: 0, padding: '10px 4px', fontWeight: 600, fontSize: 12, color: '#6b7280', textAlign: 'center', borderRight: '1px solid #e2e8f0', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                                {col.label}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Rows */}
                {tasks.map((task, ri) => {
                    const leftDays = Math.max(0, daysBetween(start, task.start));
                    const widthDays = Math.max(1, daysBetween(task.start, task.end));
                    const leftPx = leftDays * PX_PER_DAY;
                    const widthPx = widthDays * PX_PER_DAY;
                    const color = STATUS_COLORS[task.status] || '#94a3b8';

                    return (
                        <div key={task.id} style={{ display: 'flex', borderBottom: '1px solid #f1f5f9', background: ri % 2 === 0 ? '#fff' : '#f8fafc', height: ROW_HEIGHT }}>
                            {/* Label */}
                            <div style={{ width: LABEL_WIDTH, minWidth: LABEL_WIDTH, flexShrink: 0, padding: '0 16px', fontSize: 13, fontWeight: 500, color: '#374151', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', borderRight: '1px solid #e2e8f0', display: 'flex', alignItems: 'center' }} title={task.name}>
                                {task.name}
                            </div>

                            {/* Bar area */}
                            <div style={{ flex: 1, position: 'relative', width: totalWidth }}>
                                {/* Today line */}
                                {todayLeft !== null && (
                                    <div style={{ position: 'absolute', left: todayLeft + '%', top: 0, bottom: 0, width: 2, background: '#ef4444', opacity: 0.65, zIndex: 1 }} />
                                )}
                                {/* Bar */}
                                <div
                                    style={{ position: 'absolute', left: leftPx, width: widthPx, top: '50%', transform: 'translateY(-50%)', height: 26, background: color, borderRadius: 5, cursor: 'pointer', display: 'flex', alignItems: 'center', paddingLeft: 8, overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.12)', transition: 'filter 0.15s', zIndex: 2 }}
                                    onMouseEnter={e => {
                                        e.currentTarget.style.filter = 'brightness(0.85)';
                                        const r = e.currentTarget.getBoundingClientRect();
                                        setTooltip({ task, x: r.left, y: r.top });
                                    }}
                                    onMouseLeave={e => {
                                        e.currentTarget.style.filter = '';
                                        setTooltip(null);
                                    }}
                                >
                                    {widthPx > 40 && (
                                        <span style={{ color: '#fff', fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                            {task.name}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Tooltip */}
            {tooltip && (
                <div style={{ position: 'fixed', top: tooltip.y - 90, left: tooltip.x, background: 'rgba(15,24,46,0.95)', color: '#fff', padding: '10px 14px', borderRadius: 8, fontSize: 12, zIndex: 9999, pointerEvents: 'none', maxWidth: 260, boxShadow: '0 4px 20px rgba(0,0,0,0.3)' }}>
                    <div style={{ fontWeight: 700, marginBottom: 4, fontSize: 13 }}>{tooltip.task.name}</div>
                    <div style={{ color: '#94a3b8' }}>{tooltip.task.start} → {tooltip.task.end}</div>
                    <div style={{ marginTop: 4 }}>
                        Status: <span style={{ color: STATUS_COLORS[tooltip.task.status], fontWeight: 600 }}>{STATUS_LABELS[tooltip.task.status] || tooltip.task.status}</span>
                    </div>
                    <div>Progress: <strong>{tooltip.task.progress}%</strong></div>
                </div>
            )}
        </div>
    );
};

/* ------- Page ------- */
const Timeline = () => {
    const [viewMode, setViewMode] = useState('Month');

    const { data: activitiesData, isLoading } = useQuery({
        queryKey: ['activities', 'timeline'],
        queryFn: async () => {
            const res = await api.get('/activities', { params: { per_page: 200 } });
            return res.data;
        }
    });

    const activities = activitiesData?.data || [];

    const tasks = useMemo(() => activities
        .filter(a => a.start_date && a.end_date)
        .map(a => {
            let progress = 0;
            if (a.status === 'completed') progress = 100;
            else if (a.status === 'ongoing') progress = 50;
            else if (a.status === 'delayed') progress = 25;

            const startStr = a.start_date.split('T')[0];
            let endDate = new Date(a.end_date.split('T')[0]);
            const startDate = new Date(startStr);
            if (endDate <= startDate) endDate.setDate(endDate.getDate() + 1);
            const endStr = endDate.toISOString().split('T')[0];

            return { id: a.id, name: a.title || `Activity ${a.id}`, start: startStr, end: endStr, progress, status: a.status };
        }),
        [activities]);

    if (isLoading) {
        return (
            <div>
                <div className="mb-4"><SkeletonCard style={{ height: 50, width: '30%' }} /></div>
                <div className="card border-0 shadow-sm p-4"><SkeletonCard style={{ height: 400 }} /></div>
            </div>
        );
    }

    return (
        <div>
            {/* Header */}
            <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
                <div>
                    <h1 className="mb-0">Project Timeline</h1>
                    <p className="text-muted mb-0 small">Visualize activity durations and progress</p>
                </div>
                <div className="d-flex gap-2 align-items-center flex-wrap">
                    {Object.entries(STATUS_COLORS).map(([status, color]) => (
                        <div key={status} className="d-flex align-items-center gap-1">
                            <span style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: color, display: 'inline-block' }} />
                            <span className="text-capitalize" style={{ fontSize: 12, color: '#6b7280' }}>{status}</span>
                        </div>
                    ))}
                    <div className="btn-group ms-2">
                        {VIEW_MODES.map(mode => (
                            <button key={mode} className={`btn btn-sm ${viewMode === mode ? 'btn-primary' : 'btn-outline-secondary'}`} onClick={() => setViewMode(mode)}>
                                {mode}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Chart */}
            <div className="card border-0 shadow-sm" style={{ overflow: 'hidden' }}>
                {tasks.length > 0
                    ? <GanttChart tasks={tasks} viewMode={viewMode} />
                    : <div className="text-center p-5 text-muted"><p className="mb-0">No activities with valid start and end dates found.</p></div>
                }
            </div>
        </div>
    );
};

export default Timeline;
