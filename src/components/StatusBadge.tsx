const STYLES: Record<string, string> = {
  ACTIVE: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  SUCCEEDED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
  CREATED: 'bg-amber-50 text-amber-800 border-amber-200',
  PAST_DUE: 'bg-amber-50 text-amber-800 border-amber-200',
  FAILED: 'bg-red-50 text-red-800 border-red-200',
  CANCELLED: 'bg-slate-100 text-slate-700 border-slate-200',
  EXPIRED: 'bg-slate-100 text-slate-700 border-slate-200',
  REFUNDED: 'bg-violet-50 text-violet-800 border-violet-200',
};

const LABELS: Record<string, string> = {
  ACTIVE: 'Active',
  SUCCEEDED: 'Paid',
  PENDING: 'Pending',
  CREATED: 'Pending',
  PAST_DUE: 'Payment due',
  FAILED: 'Failed',
  CANCELLED: 'Cancelled',
  EXPIRED: 'Expired',
  REFUNDED: 'Refunded',
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 text-xs font-medium border rounded-full whitespace-nowrap ${
        STYLES[status] ?? 'bg-slate-100 text-slate-700 border-slate-200'
      }`}
    >
      {LABELS[status] ?? status}
    </span>
  );
}
