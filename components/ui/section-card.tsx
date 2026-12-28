import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type SectionCardProps = {
    title: string;
    description?: string;
    action?: ReactNode;
    className?: string;
    children: ReactNode;
};

const SectionCard = ({ title, description, action, className, children }: SectionCardProps) => (
    <section className={cn('rounded-xl border border-white/10 bg-white/5 p-5', className)}>
        <div className="flex items-center justify-between gap-3">
            <div>
                <h2 className="text-xl font-semibold text-gray-100">{title}</h2>
                {description && <p className="mt-1 text-sm text-gray-400">{description}</p>}
            </div>
            {action}
        </div>
        <div className="mt-5">{children}</div>
    </section>
);

export default SectionCard;