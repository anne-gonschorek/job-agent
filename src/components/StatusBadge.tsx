import type { ApplicationStatus } from '@/lib/types'

const config: Record<ApplicationStatus, { label: string; classes: string }> = {
  draft: { label: 'Draft', classes: 'bg-zinc-100 text-zinc-600' },
  submitted: { label: 'Submitted', classes: 'bg-blue-50 text-blue-700' },
  interviewing: { label: 'Interviewing', classes: 'bg-amber-50 text-amber-700' },
  rejected: { label: 'Rejected', classes: 'bg-red-50 text-red-600' },
  offer: { label: 'Offer', classes: 'bg-green-50 text-green-700' },
}

export default function StatusBadge({ status }: { status: ApplicationStatus }) {
  const { label, classes } = config[status]
  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${classes}`}>{label}</span>
  )
}
