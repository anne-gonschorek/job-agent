'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import type { Application } from '@/lib/types'
import CopyButton from '@/components/CopyButton'

type Tab = 'cv' | 'cover' | 'analysis'

export default function ApplyPage() {
  const router = useRouter()
  const [jobAd, setJobAd] = useState('')
  const [generating, setGenerating] = useState(false)
  const [result, setResult] = useState<Application | null>(null)
  const [activeTab, setActiveTab] = useState<Tab>('cv')
  const [error, setError] = useState('')

  const handleGenerate = async () => {
    if (!jobAd.trim()) return
    setGenerating(true)
    setError('')
    const res = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobAdText: jobAd }),
    })
    const data = await res.json()
    if (data.error) {
      setError(data.error)
      setGenerating(false)
      return
    }
    setResult(data.application)
    setGenerating(false)
  }

  const handleStatusUpdate = async (status: string) => {
    if (!result) return
    await fetch(`/api/applications/${result.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    router.push(`/applications/${result.id}`)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900">New Application</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Paste a job ad and get a tailored CV and cover letter in seconds.
        </p>
      </div>

      {!result ? (
        <div className="space-y-4">
          <textarea
            value={jobAd}
            onChange={e => setJobAd(e.target.value)}
            placeholder="Paste the full job description here..."
            rows={14}
            className="w-full rounded-xl border border-zinc-200 bg-white p-4 text-sm text-zinc-800 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900 resize-none"
          />

          {error && (
            <div className="rounded-lg bg-red-50 border border-red-100 p-3 text-sm text-red-600">
              {error}{' '}
              {error.includes('CV') && (
                <Link href="/profile" className="underline font-medium">Upload your CV</Link>
              )}
            </div>
          )}

          <button
            onClick={handleGenerate}
            disabled={!jobAd.trim() || generating}
            className="rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-40 transition-colors"
          >
            {generating ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Generating...
              </span>
            ) : 'Generate tailored application'}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Job header */}
          <div className="rounded-xl bg-white border border-zinc-100 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-zinc-900">
                  {result.jobAd.role ?? 'Role'}{' '}
                  {result.jobAd.company && <span className="text-zinc-400 font-normal">at {result.jobAd.company}</span>}
                </p>
                {result.jobAd.location && (
                  <p className="text-sm text-zinc-400 mt-0.5">{result.jobAd.location}</p>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => { setResult(null); setJobAd('') }}
                  className="text-xs px-3 py-1.5 rounded border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 transition-colors"
                >
                  Start over
                </button>
                <button
                  onClick={() => handleStatusUpdate('submitted')}
                  className="text-xs px-3 py-1.5 rounded bg-zinc-900 text-white hover:bg-zinc-700 transition-colors"
                >
                  Mark as submitted
                </button>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 rounded-lg bg-zinc-100 p-1 w-fit">
            {(['cv', 'cover', 'analysis'] as Tab[]).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  activeTab === tab
                    ? 'bg-white text-zinc-900 shadow-sm'
                    : 'text-zinc-500 hover:text-zinc-700'
                }`}
              >
                {tab === 'cv' ? 'Tailored CV' : tab === 'cover' ? 'Cover Letter' : 'Analysis'}
              </button>
            ))}
          </div>

          {/* Content */}
          <div className="rounded-xl bg-white border border-zinc-100">
            <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-100">
              <p className="text-xs text-zinc-500 font-medium uppercase tracking-wide">
                {activeTab === 'cv' ? 'Tailored CV' : activeTab === 'cover' ? 'Cover Letter' : 'Why you fit'}
              </p>
              {activeTab !== 'analysis' && (
                <CopyButton
                  text={activeTab === 'cv' ? result.output.tailoredCV : result.output.coverLetter}
                />
              )}
            </div>

            <div className="p-5">
              {activeTab === 'cv' && (
                <pre className="whitespace-pre-wrap text-sm text-zinc-800 font-sans leading-relaxed">
                  {result.output.tailoredCV}
                </pre>
              )}
              {activeTab === 'cover' && (
                <pre className="whitespace-pre-wrap text-sm text-zinc-800 font-sans leading-relaxed">
                  {result.output.coverLetter}
                </pre>
              )}
              {activeTab === 'analysis' && (
                <div className="space-y-4">
                  <div>
                    <p className="text-sm font-semibold text-zinc-800 mb-2">Key match points</p>
                    <ul className="space-y-1.5">
                      {result.output.keyMatchPoints.map((point, i) => (
                        <li key={i} className="flex gap-2 text-sm text-zinc-600">
                          <span className="text-green-500 mt-0.5">✓</span>
                          {point}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="pt-3 border-t border-zinc-100">
                    <p className="text-sm font-semibold text-zinc-800 mb-1">Tailoring notes</p>
                    <p className="text-sm text-zinc-500 leading-relaxed">{result.output.tailoringNotes}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Interview prep shortcut */}
          <div className="rounded-xl bg-zinc-900 text-white p-4 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Prepare for interview</p>
              <p className="text-xs text-zinc-400 mt-0.5">Get likely questions and talking points for this role.</p>
            </div>
            <Link
              href={`/applications/${result.id}?prep=1`}
              className="text-xs px-3 py-1.5 rounded border border-zinc-700 hover:bg-zinc-800 transition-colors"
            >
              Interview Prep
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
