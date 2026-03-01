import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { toast } from 'react-toastify';
import { FiPlus, FiTrash2, FiCheckSquare, FiSquare } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';

const SubTasksList = ({ activityId, isEditable = true }) => {
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const [newTaskTitle, setNewTaskTitle] = useState('');

    const { data: subTasks = [], isLoading } = useQuery({
        queryKey: ['subTasks', activityId],
        queryFn: async () => {
            const res = await api.get(`/activities/${activityId}/sub-tasks`);
            return res.data;
        },
        enabled: !!activityId
    });

    const addMutation = useMutation({
        mutationFn: async (title) => {
            return api.post(`/activities/${activityId}/sub-tasks`, { title });
        },
        onSuccess: () => {
            setNewTaskTitle('');
            queryClient.invalidateQueries(['subTasks', activityId]);
        },
        onError: (err) => {
            toast.error(err.response?.data?.message || 'Error adding sub-task');
        }
    });

    const toggleMutation = useMutation({
        mutationFn: async (subTask) => {
            return api.put(`/activities/${activityId}/sub-tasks/${subTask.id}`, {
                is_completed: !subTask.is_completed
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['subTasks', activityId]);
        },
        onError: (err) => {
            toast.error('Error updating sub-task');
        }
    });

    const deleteMutation = useMutation({
        mutationFn: async (subTaskId) => {
            return api.delete(`/activities/${activityId}/sub-tasks/${subTaskId}`);
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['subTasks', activityId]);
        },
        onError: (err) => {
            toast.error('Error deleting sub-task');
        }
    });

    const handleAdd = (e) => {
        e.preventDefault();
        if (!newTaskTitle.trim()) return;
        addMutation.mutate(newTaskTitle);
    };

    if (isLoading) return <div className="spinner-border spinner-border-sm text-primary" />;

    const completedCount = subTasks.filter(st => st.is_completed).length;
    const progress = subTasks.length === 0 ? 0 : Math.round((completedCount / subTasks.length) * 100);

    return (
        <div className="subtasks-section mt-4 pt-3 border-top">
            <div className="d-flex justify-content-between align-items-center mb-2">
                <h6 className="mb-0">Sub-tasks / Checklists</h6>
                {subTasks.length > 0 && (
                    <span className="badge bg-secondary">{completedCount}/{subTasks.length} ({progress}%)</span>
                )}
            </div>

            {subTasks.length > 0 && (
                <div className="progress mb-3" style={{ height: '5px' }}>
                    <div className={`progress-bar ${progress === 100 ? 'bg-success' : 'bg-primary'}`} role="progressbar" style={{ width: `${progress}%` }} />
                </div>
            )}

            <div className="list-group mb-3">
                {subTasks.length === 0 && (
                    <div className="text-muted small py-2">No sub-tasks added yet.</div>
                )}
                {subTasks.map(task => (
                    <div key={task.id} className="list-group-item d-flex justify-content-between align-items-center py-2 px-3">
                        <div
                            className="d-flex align-items-center gap-2 flex-grow-1"
                            style={{ cursor: isEditable ? 'pointer' : 'default', opacity: task.is_completed ? 0.6 : 1 }}
                            onClick={() => isEditable && toggleMutation.mutate(task)}
                        >
                            {isEditable ? (
                                task.is_completed ? <FiCheckSquare className="text-success" /> : <FiSquare className="text-muted" />
                            ) : (
                                task.is_completed ? <FiCheckSquare className="text-success" /> : <FiSquare className="text-muted" />
                            )}
                            <span style={{ textDecoration: task.is_completed ? 'line-through' : 'none' }}>
                                {task.title}
                            </span>
                        </div>
                        {isEditable && (
                            <button
                                className="btn btn-sm btn-link text-danger p-0 ms-2"
                                onClick={(e) => { e.stopPropagation(); deleteMutation.mutate(task.id); }}
                                disabled={deleteMutation.isLoading}
                            >
                                <FiTrash2 />
                            </button>
                        )}
                    </div>
                ))}
            </div>

            {isEditable && (
                <form onSubmit={handleAdd} className="d-flex gap-2">
                    <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="Add new item..."
                        value={newTaskTitle}
                        onChange={(e) => setNewTaskTitle(e.target.value)}
                        disabled={addMutation.isLoading}
                    />
                    <button type="submit" className="btn btn-sm btn-outline-primary" disabled={!newTaskTitle.trim() || addMutation.isLoading}>
                        <FiPlus /> Add
                    </button>
                </form>
            )}
        </div>
    );
};

export default SubTasksList;
