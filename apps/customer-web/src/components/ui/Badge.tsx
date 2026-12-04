import { clsx } from 'clsx';

type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'info';

const variantMap: Record<BadgeVariant, string> = {
  default: 'bg-gray-100 text-gray-700',
  success: 'bg-green-100 text-green-700',
  warning: 'bg-yellow-100 text-yellow-700',
  danger: 'bg-red-100 text-red-700',
  info: 'bg-blue-100 text-blue-700',
};

const statusMap: Record<string, BadgeVariant> = {
  pending: 'warning',
  confirmed: 'info',
  preparing: 'info',
  ready: 'success',
  completed: 'success',
  cancelled: 'danger',
  paid: 'success',
  failed: 'danger',
  expired: 'danger',
};

export function Badge({ label, variant, status }: { label: string; variant?: BadgeVariant; status?: string }) {
  const v = variant ?? (status ? statusMap[status] ?? 'default' : 'default');
  return (
    <span className={clsx('inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold', variantMap[v])}>
      {label}
    </span>
  );
}
