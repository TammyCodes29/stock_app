type ErrorStateProps = {
    title: string;
    description?: string;
};

const ErrorState = ({ title, description }: ErrorStateProps) => (
    <p role="status" className="rounded-lg border border-yellow-400/20 bg-yellow-400/5 p-4 text-sm text-yellow-200">
        {title}{description ? ` ${description}` : ''}
    </p>
);

export default ErrorState;