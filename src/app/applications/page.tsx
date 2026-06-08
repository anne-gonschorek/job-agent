'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import StatusBadge from '@/components/StatusBadge'
import type { Application } from '@/lib/types'

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/applications')
      .then(r => r.json())
      .then(d => { setApplications(d.applications ?? []); setLoading(false) })
  }, [])

  if (loading) return <div className="text-zinc-400 text-sm">Loading...</div>

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-zinc-900">Applications</h1>
        <Link
          href="/apply"
          className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 transition-colors"
        >
          New Application
        </Link>
      </div>

      {applications.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-8 text-center">
          <p className="text-zinc-600 font-medium">No applications yet</p>
          <Link href="/apply" className="mt-3 inline-block text-sm text-zinc-500 underline hover:text-zinc-900">
            Create your first one
          </Link>
        </div>
      ) : (
        <div className="space-y-2">
          {applications.map(app => (
            <Link
              key={app.id}
              href={`/applications/${app.id}`}
              className="flex items-center justify-between rounded-xl bg-white border border-zinc-100 px-4 py-3 hover:border-zinc-300 transition-colors"
            >
              <div>
                <p className="text-sm font-medium text-zinc-900">
                  {app.jobAd.role ?? 'Untitled role'}{' '}
                  {app.jobAd.company && (
                    <span className="text-zinc-400 font-normal">at {app.jobAd.company}</span>
                  )}
                </p>
                <p className="text-xs text-zinc-400 mt-0.5">
                  {new Date(app.createdAt).toLocaleDateString('en-GB', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                  {app.jobAd.location && ` · ${app.jobAd.location}`}
                </p>
              </div>
              <StatusBadge status={app.status} />
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
