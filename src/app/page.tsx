'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import StatusBadge from '@/components/StatusBadge'
import type { Application, UserProfile } from '@/lib/types'

export default function Dashboard() {
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [applications, setApplications] = useState<Application[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      fetch('/api/profile').then(r => r.json()),
      fetch('/api/applications').then(r => r.json()),
    ]).then(([profileData, appsData]) => {
      setProfile(profileData.profile)
      setApplications(appsData.applications ?? [])
      setLoading(false)
    })
  }, [])

  const stats = {
    total: applications.length,
    submitted: applications.filter(a => a.status === 'submitted').length,
    interviewing: applications.filter(a => a.status === 'interviewing').length,
    offers: applications.filter(a => a.status === 'offer').length,
  }

  if (loading) {
    return <div className="text-zinc-400 text-sm">Loading...</div>
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900">
            {profile ? `Welcome back, ${profile.name.split(' ')[0]}` : 'Welcome to JobAgent'}
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            {profile
              ? 'Your personal job application assistant'
              : 'Start by uploading your CV to build your profile.'}
          </p>
        </div>
        <Link
          href="/apply"
          className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 transition-colors"
        >
          New Application
        </Link>
      </div>

      {/* No profile CTA */}
      {!profile && (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-8 text-center">
          <p className="text-zinc-600 font-medium">No profile yet</p>
          <p className="mt-1 text-sm text-zinc-400">
            Upload your CV once and the agent will tailor every application automatically.
          </p>
          <Link
            href="/profile"
            className="mt-4 inline-block rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 transition-colors"
          >
            Upload CV
          </Link>
        </div>
      )}

      {/* Stats */}
      {applications.length > 0 && (
        <div className="grid grid-cols-4 gap-4">
          {[
            { label: 'Total', value: stats.total },
            { label: 'Submitted', value: stats.submitted },
            { label: 'Interviewing', value: stats.interviewing },
            { label: 'Offers', value: stats.offers },
          ].map(({ label, value }) => (
            <div key={label} className="rounded-xl bg-white border border-zinc-100 p-4">
              <p className="text-2xl font-semibold text-zinc-900">{value}</p>
              <p className="text-sm text-zinc-500 mt-0.5">{label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Voice profile indicator */}
      {profile?.voiceNotes && (
        <div className="rounded-xl bg-amber-50 border border-amber-100 p-4">
          <p className="text-sm font-medium text-amber-800">Voice profile active</p>
          <p className="text-xs text-amber-600 mt-0.5 line-clamp-2">{profile.voiceNotes}</p>
        </div>
      )}

      {/* Recent applications */}
      {applications.length > 0 && (
        <div>
          <h2 className="text-base font-semibold text-zinc-900 mb-3">Recent Applications</h2>
          <div className="space-y-2">
            {applications.slice(0, 8).map(app => (
              <Link
                key={app.id}
                href={`/applications/${app.id}`}
                className="flex items-center justify-between rounded-xl bg-white border border-zinc-100 px-4 py-3 hover:border-zinc-300 transition-colors"
              >
                <div>
                  <p className="text-sm font-medium text-zinc-900">
                    {app.jobAd.role ?? 'Role unknown'}{' '}
                    {app.jobAd.company && (
                      <span className="text-zinc-400">at {app.jobAd.company}</span>
                    )}
                  </p>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {new Date(app.createdAt).toLocaleDateString('en-GB', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                </div>
                <StatusBadge status={app.status} />
              </Link>
            ))}
          </div>
          {applications.length > 8 && (
            <Link href="/applications" className="mt-3 block text-sm text-zinc-500 hover:text-zinc-900">
              View all {applications.length} applications
            </Link>
          )}
        </div>
      )}

      {applications.length === 0 && profile && (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-8 text-center">
          <p className="text-zinc-600 font-medium">No applications yet</p>
          <p className="mt-1 text-sm text-zinc-400">
            Paste a job ad to generate your first tailored CV and cover letter.
          </p>
          <Link
            href="/apply"
            className="mt-4 inline-block rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 transition-colors"
          >
            Apply to your first job
          </Link>
        </div>
      )}
    </div>
  )
}
