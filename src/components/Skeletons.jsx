import React from 'react';

export const SkeletonCard = ({ style }) => (
    <div className="skeleton-card" style={style}>
        <div className="skeleton-avatar"></div>
        <div className="skeleton-line w-75"></div>
        <div className="skeleton-line w-50"></div>
    </div>
);

export const SkeletonTable = ({ rows = 5, columns = 5 }) => (
    <div className="table-responsive">
        <table className="table">
            <thead>
                <tr>
                    {Array.from({ length: columns }).map((_, i) => (
                        <th key={i}><div className="skeleton-line w-75"></div></th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {Array.from({ length: rows }).map((_, r) => (
                    <tr key={r}>
                        {Array.from({ length: columns }).map((_, c) => (
                            <td key={c}><div className="skeleton-line w-100"></div></td>
                        ))}
                    </tr>
                ))}
            </tbody>
        </table>
    </div>
);

export const SkeletonChart = ({ height = 300 }) => (
    <div className="skeleton-chart" style={{ height }}>
        <div className="skeleton-line skeleton-bar" style={{ height: '60%' }}></div>
        <div className="skeleton-line skeleton-bar" style={{ height: '80%' }}></div>
        <div className="skeleton-line skeleton-bar" style={{ height: '40%' }}></div>
        <div className="skeleton-line skeleton-bar" style={{ height: '90%' }}></div>
        <div className="skeleton-line skeleton-bar" style={{ height: '50%' }}></div>
    </div>
);
