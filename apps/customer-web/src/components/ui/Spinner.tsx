import { clsx } from 'clsx';

export function Spinner({ size = 'md', className }: { size?: 'sm' | 'md' | 'lg'; className?: string }) {
  return (
    <div
      className={clsx(
        'border-4 border-gray-200 border-t-brand-500 rounded-full animate-spin',
        { 'w-5 h-5': size === 'sm', 'w-8 h-8': size === 'md', 'w-12 h-12': size === 'lg' },
        className,
      )}
    />
  );
}

export function PageLoader() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-cream-100">
      <Spinner size="lg" />
      <p className="text-brand-400 text-sm font-medium">Memuat...</p>
    </div>
  );
}
