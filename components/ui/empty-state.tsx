import type { ReactNode } from 'react';

type EmptyStateProps = {
    title: string;
    description?: string;
    action?: ReactNode;
    className?: string;
};

const EmptyState = ({ title, description, action, className = '' }: EmptyStateProps) => (
    <div className={`rounded-lg border border-white/10 p-4 text-sm text-gray-400 ${className}`}>
        <p>{title}</p>
        {description && <p className="mt-1">{description}</p>}
        {action && <div className="mt-3">{action}</div>}
    </div>
);

export default EmptyState;