const STATUS_STYLES: Record<string, string> = {
  Queued: 'bg-indigo-100 text-indigo-800',
  Available: 'bg-indigo-100 text-indigo-800',
  'Needs attention': 'bg-amber-100 text-amber-800',
  Applied: 'bg-sky-100 text-sky-800',
  Interview: 'bg-violet-100 text-violet-800',
  Offer: 'bg-emerald-100 text-emerald-800',
  Rejected: 'bg-rose-100 text-rose-800',
  Blocked: 'bg-amber-100 text-amber-800',
  Closed: 'bg-zinc-200 text-zinc-700',
  Skipped: 'bg-zinc-100 text-zinc-500',
}

export function StatusBadge({ status }: { status: string }) {
  const style = STATUS_STYLES[status] ?? 'bg-zinc-100 text-zinc-700'
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${style}`}
    >
      {status}
    </span>
  )
}
