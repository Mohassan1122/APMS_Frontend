import React, { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';

const CommentsSection = ({ activityId }) => {
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const [newComment, setNewComment] = useState('');
    const commentsEndRef = useRef(null);

    const { data: comments = [], isLoading } = useQuery({
        queryKey: ['comments', activityId],
        queryFn: async () => {
            const res = await api.get(`/activities/${activityId}/comments`);
            return res.data.data;
        },
        enabled: !!activityId
    });

    const commentMutation = useMutation({
        mutationFn: async (text) => {
            return api.post(`/activities/${activityId}/comments`, { comment: text });
        },
        onSuccess: () => {
            setNewComment('');
            queryClient.invalidateQueries(['comments', activityId]);
        },
        onError: (err) => {
            toast.error(err.response?.data?.message || 'Error posting comment');
        }
    });

    useEffect(() => {
        if (!activityId || !window.Echo) return;

        const channel = window.Echo.private(`activity.${activityId}`);
        channel.listen('CommentPosted', (e) => {
            console.log('Comment received:', e.comment);
            // Append the new comment to the cache
            queryClient.setQueryData(['comments', activityId], (oldData) => {
                if (!oldData) return [e.comment];
                // Check if comment already exists (if we posted it ourselves, though invalidateQueries usually handles ours, but Echo could be faster or slower)
                if (oldData.find(c => c.id === e.comment.id)) return oldData;
                return [...oldData, e.comment];
            });
        });

        return () => {
            window.Echo.leave(`activity.${activityId}`);
        };
    }, [activityId, queryClient]);

    // Scroll to bottom when comments change
    useEffect(() => {
        commentsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [comments]);

    const handlePost = (e) => {
        e.preventDefault();
        if (!newComment.trim()) return;
        commentMutation.mutate(newComment);
    };

    if (isLoading) {
        return <div className="text-center py-3"><span className="spinner-border spinner-border-sm text-primary" /> Loading comments...</div>;
    }

    return (
        <div className="comments-section mt-4 border-top pt-3">
            <h6>Discussion & Comments</h6>

            <div className="comments-list mb-3 px-2" style={{ maxHeight: '300px', overflowY: 'auto', backgroundColor: '#f8f9fa', borderRadius: '8px', padding: '10px' }}>
                {comments.length === 0 ? (
                    <div className="text-muted text-center py-3">No comments yet. Start the conversation!</div>
                ) : (
                    comments.map(c => (
                        <div key={c.id} className={`d-flex mb-3 ${c.user.id === user?.id ? 'justify-content-end' : 'justify-content-start'}`}>
                            <div className={`p-2 rounded ${c.user.id === user?.id ? 'bg-primary text-white' : 'bg-white border'}`} style={{ maxWidth: '80%' }}>
                                <div className="d-flex justify-content-between align-items-baseline mb-1">
                                    <strong className="me-3" style={{ fontSize: '0.85rem' }}>{c.user.id === user?.id ? 'You' : c.user.name}</strong>
                                    <small style={{ fontSize: '0.75rem', opacity: 0.8 }}>{new Date(c.created_at).toLocaleString()}</small>
                                </div>
                                <div style={{ whiteSpace: 'pre-wrap', fontSize: '0.9rem' }}>{c.comment}</div>
                            </div>
                        </div>
                    ))
                )}
                <div ref={commentsEndRef} />
            </div>

            <form onSubmit={handlePost} className="d-flex gap-2">
                <input
                    type="text"
                    className="form-control"
                    placeholder="Write a comment..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    disabled={commentMutation.isLoading}
                />
                <button type="submit" className="btn btn-primary px-4" disabled={!newComment.trim() || commentMutation.isLoading}>
                    {commentMutation.isLoading ? <span className="spinner-border spinner-border-sm" /> : 'Post'}
                </button>
            </form>
        </div>
    );
};

export default CommentsSection;
