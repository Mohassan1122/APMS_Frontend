import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import { FrappeGantt } from 'frappe-gantt-react';
import { SkeletonCard } from '../components/Skeletons';

const Timeline = () => {
    const [viewMode, setViewMode] = useState('Month');

    const { data: activitiesData, isLoading } = useQuery({
        queryKey: ['activities', 'timeline'],
        queryFn: async () => {
            const res = await api.get('/activities', { params: { per_page: 100 } });
            return res.data;
        }
    });

    const activities = activitiesData?.data || [];

    // Format tasks for Frappe Gantt
    const tasks = activities
        .filter(a => a.start_date && a.end_date)
        .map(a => {
            let progress = 0;
            switch (a.status) {
                case 'completed': progress = 100; break;
                case 'ongoing': progress = 50; break;
                case 'delayed': progress = 25; break;
                default: progress = 0; break;
            }

            return {
                id: a.id.toString(),
                name: a.title,
                start: a.start_date.split('T')[0],
                end: a.end_date.split('T')[0],
                progress: progress,
                dependencies: '',
                custom_class: `gantt-status-${a.status}`
            };
        });

    if (isLoading) {
        return (
            <div>
                <div className="page-header">
                    <SkeletonCard style={{ height: 60, width: '30%' }} />
                </div>
                <div className="card border-0 shadow-sm p-4">
                    <SkeletonCard style={{ height: 400 }} />
                </div>
            </div>
        );
    }

    return (
        <div>
            <div className="page-header d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h1>Project Timeline</h1>
                    <p className="text-muted mb-0">Visualize activity durations and progress</p>
                </div>
                <div className="btn-group">
                    {['Quarter Day', 'Half Day', 'Day', 'Week', 'Month'].map(mode => (
                        <button
                            key={mode}
                            className={`btn btn-sm ${viewMode === mode ? 'btn-primary' : 'btn-outline-primary'}`}
                            onClick={() => setViewMode(mode)}
                        >
                            {mode}
                        </button>
                    ))}
                </div>
            </div>

            <div className="card border-0 shadow-sm">
                <div className="card-body" style={{ overflowX: 'auto' }}>
                    {tasks.length > 0 ? (
                        <FrappeGantt
                            tasks={tasks}
                            viewMode={viewMode}
                            onClick={task => console.log('Click', task)}
                            onDateChange={(task, start, end) => console.log('Date change', task, start, end)}
                            onProgressChange={(task, progress) => console.log('Progress change', task, progress)}
                            onTasksChange={tasks => console.log('Tasks change', tasks)}
                        />
                    ) : (
                        <div className="text-center p-5 text-muted">
                            <p>No activities with valid start and end dates found.</p>
                        </div>
                    )}
                </div>
            </div>

            <style>{`
                .gantt-status-completed .bar { fill: #27ae60 !important; }
                .gantt-status-ongoing .bar { fill: #2563EB !important; }
                .gantt-status-pending .bar { fill: #f39c12 !important; }
                .gantt-status-delayed .bar { fill: #e74c3c !important; }
            `}</style>
        </div>
    );
};

export default Timeline;
