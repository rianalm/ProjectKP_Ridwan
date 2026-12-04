import { clsx } from 'clsx';
import { ORDER_STATUS_COLOR, ORDER_STATUS_LABEL } from '../../utils/format';

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={clsx('inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold', ORDER_STATUS_COLOR[status] ?? 'bg-gray-100 text-gray-600')}>
      {ORDER_STATUS_LABEL[status] ?? status}
    </span>
  );
}

export function Badge({ label, className }: { label: string; className?: string }) {
  return (
    <span className={clsx('inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold', className ?? 'bg-gray-100 text-gray-700')}>
      {label}
    </span>
  );
}
