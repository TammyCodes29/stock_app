import type { ReactNode } from 'react';

type SectionHeadingProps = {
    eyebrow?: string;
    title: string;
    description?: string;
    action?: ReactNode;
};

const SectionHeading = ({ eyebrow, title, description, action }: SectionHeadingProps) => (
    <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
            {eyebrow && <p className="text-sm font-medium uppercase tracking-[0.2em] text-yellow-400">{eyebrow}</p>}
            <h1 className="mt-2 text-3xl font-semibold text-gray-100">{title}</h1>
            {description && <p className="mt-2 text-gray-400">{description}</p>}
        </div>
        {action}
    </div>
);

export default SectionHeading;