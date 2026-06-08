'use client'

import { useEffect, useState, use } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import CopyButton from '@/components/CopyButton'
import StatusBadge from '@/components/StatusBadge'
import type { Application, ApplicationStatus, MatchScore, CategoryScore } from '@/lib/types'

type Tab = 'cv' | 'cover' | 'analysis' | 'prep'

export default function ApplicationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const searchParams = useSearchParams()
  const [app, setApp] = useState<Application | null>(null)
  const [activeTab, setActiveTab] = useState<Tab>(searchParams.get('prep') ? 'prep' : 'cv')
  const [prep, setPrep] = useState<{ questions: { q: string; hint: string }[]; talkingPoints: string[] } | null>(null)
  const [loadingPrep, setLoadingPrep] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  // Score state
  const [scoringLoading, setScoringLoading] = useState(false)
  const [scoreExpanded, setScoreExpanded] = useState(false)

  // Inline edit state
  const [editingCV, setEditingCV] = useState(false)
  const [editingCover, setEditingCover] = useState(false)
  const [cvDraft, setCvDraft] = useState('')
  const [coverDraft, setCoverDraft] = useState('')

  // Redo state
  const [redoingCV, setRedoingCV] = useState(false)
  const [redoingCover, setRedoingCover] = useState(false)
  const [cvFeedback, setCvFeedback] = useState('')
  const [coverFeedback, setCoverFeedback] = useState('')
  const [regenerating, setRegenerating] = useState(false)

  // Submitted version state
  const [markingCV, setMarkingCV] = useState(false)
  const [markingCover, setMarkingCover] = useState(false)
  const [submittedCVDraft, setSubmittedCVDraft] = useState('')
  const [submittedCoverDraft, setSubmittedCoverDraft] = useState('')

  useEffect(() => {
    fetch(`/api/applications/${id}`)
      .then(r => r.json())
      .then(d => {
        setApp(d.application)
        setCvDraft(d.application?.output?.tailoredCV ?? '')
        setCoverDraft(d.application?.output?.coverLetter ?? '')
        setLoading(false)
      })
  }, [id])

  const updateStatus = async (status: ApplicationStatus) => {
    if (!app) return
    setSaving(true)
    const res = await fetch(`/api/applications/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    const data = await res.json()
    setApp(data.application)
    setSaving(false)
  }

  const saveContent = async (field: 'tailoredCV' | 'coverLetter', value: string) => {
    if (!app) return
    setSaving(true)
    const res = await fetch(`/api/applications/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ output: { ...app.output, [field]: value } }),
    })
    const data = await res.json()
    setApp(data.application)
    setSaving(false)
    if (field === 'tailoredCV') setEditingCV(false)
    if (field === 'coverLetter') setEditingCover(false)
  }

  const saveSubmitted = async (field: 'submittedCV' | 'submittedCoverLetter', value: string) => {
    if (!app) return
    setSaving(true)
    const res = await fetch(`/api/applications/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ output: { ...app.output, [field]: value } }),
    })
    const data = await res.json()
    setApp(data.application)
    setSaving(false)
    if (field === 'submittedCV') setMarkingCV(false)
    if (field === 'submittedCoverLetter') setMarkingCover(false)
  }

  const calculateScore = async () => {
    setScoringLoading(true)
    const res = await fetch(`/api/applications/${id}/score`, { method: 'POST' })
    const data = await res.json()
    setApp(data.application)
    setScoringLoading(false)
  }

  const regenerate = async (field: 'tailoredCV' | 'coverLetter', feedback: string) => {
    if (!feedback.trim()) return
    setRegenerating(true)
    const res = await fetch(`/api/applications/${id}/regenerate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ field, feedback }),
    })
    const data = await res.json()
    setApp(data.application)
    if (field === 'tailoredCV') {
      setCvDraft(data.content)
      setCvFeedback('')
      setRedoingCV(false)
    } else {
      setCoverDraft(data.content)
      setCoverFeedback('')
      setRedoingCover(false)
    }
    setRegenerating(false)
  }

  useEffect(() => {
    if (activeTab === 'prep' && !prep && app) {
      setLoadingPrep(true)
      fetch('/api/interview-prep', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ applicationId: id }),
      })
        .then(r => r.json())
        .then(d => { setPrep(d.prep); setLoadingPrep(false) })
    }
  }, [activeTab, prep, app, id])

  if (loading) return <div className="text-zinc-400 text-sm">Loading...</div>
  if (!app) return <div className="text-zinc-400 text-sm">Application not found.</div>

  const statuses: ApplicationStatus[] = ['draft', 'submitted', 'interviewing', 'rejected', 'offer']

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <Link href="/applications" className="text-xs text-zinc-400 hover:text-zinc-900 mb-1 block">
            All applications
          </Link>
          <h1 className="text-xl font-semibold text-zinc-900">
            {app.jobAd.role ?? 'Application'}{' '}
            {app.jobAd.company && <span className="text-zinc-400 font-normal">at {app.jobAd.company}</span>}
          </h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            {new Date(app.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
            {app.jobAd.location && ` · ${app.jobAd.location}`}
          </p>
        </div>
        <StatusBadge status={app.status} />
      </div>

      {/* Match score */}
      {app.output.matchScore ? (
        <MatchScoreCard score={app.output.matchScore} expanded={scoreExpanded} onToggle={() => setScoreExpanded(e => !e)} />
      ) : (
        <div className="rounded-xl bg-white border border-zinc-100 p-4 flex items-center justify-between">
          <p className="text-xs text-zinc-400">No match score yet</p>
          <button
            onClick={calculateScore}
            disabled={scoringLoading}
            className="text-xs px-3 py-1.5 rounded border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 disabled:opacity-40 transition-colors"
          >
            {scoringLoading ? 'Scoring...' : 'Score this application'}
          </button>
        </div>
      )}

      {/* Status pipeline */}
      <div className="rounded-xl bg-white border border-zinc-100 p-4">
        <p className="text-xs text-zinc-500 font-medium mb-3">Update status</p>
        <div className="flex gap-2 flex-wrap">
          {statuses.map(s => (
            <button
              key={s}
              onClick={() => updateStatus(s)}
              disabled={saving || s === app.status}
              className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                s === app.status
                  ? 'bg-zinc-900 text-white border-zinc-900'
                  : 'bg-white text-zinc-600 border-zinc-200 hover:border-zinc-400'
              }`}
            >
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 rounded-lg bg-zinc-100 p-1 w-fit">
        {(['cv', 'cover', 'analysis', 'prep'] as Tab[]).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
              activeTab === tab
                ? 'bg-white text-zinc-900 shadow-sm'
                : 'text-zinc-500 hover:text-zinc-700'
            }`}
          >
            {tab === 'cv' ? 'CV' : tab === 'cover' ? 'Cover Letter' : tab === 'analysis' ? 'Analysis' : 'Interview Prep'}
          </button>
        ))}
      </div>

      {/* Content panel */}
      <div className="rounded-xl bg-white border border-zinc-100">

        {/* ── CV tab ─────────────────────────────────────────────────── */}
        {activeTab === 'cv' && (
          <>
            <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-100">
              <div className="flex items-center gap-2">
                <p className="text-xs text-zinc-500 font-medium uppercase tracking-wide">Tailored CV</p>
                {app.output.submittedCV && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-green-50 text-green-700 border border-green-100">
                    submitted version saved
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                {!editingCV && !redoingCV && !markingCV && (
                  <>
                    <CopyButton text={app.output.tailoredCV} />
                    <button
                      onClick={() => { setRedoingCV(true); setCvFeedback('') }}
                      className="text-xs px-3 py-1.5 rounded border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 transition-colors"
                    >
                      Redo
                    </button>
                    <button
                      onClick={() => { setCvDraft(app.output.tailoredCV); setEditingCV(true) }}
                      className="text-xs px-3 py-1.5 rounded border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => {
                        setSubmittedCVDraft(app.output.submittedCV ?? app.output.tailoredCV)
                        setMarkingCV(true)
                      }}
                      className="text-xs px-3 py-1.5 rounded border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 transition-colors"
                    >
                      {app.output.submittedCV ? 'Update submitted' : 'Mark as submitted'}
                    </button>
                  </>
                )}
                {editingCV && (
                  <>
                    <button onClick={() => setEditingCV(false)} className="text-xs px-3 py-1.5 rounded border border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50 transition-colors">Cancel</button>
                    <button onClick={() => saveContent('tailoredCV', cvDraft)} disabled={saving} className="text-xs px-3 py-1.5 rounded bg-zinc-900 text-white hover:bg-zinc-700 disabled:opacity-40 transition-colors">
                      {saving ? 'Saving...' : 'Save version'}
                    </button>
                  </>
                )}
                {redoingCV && (
                  <>
                    <button onClick={() => setRedoingCV(false)} disabled={regenerating} className="text-xs px-3 py-1.5 rounded border border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50 disabled:opacity-40 transition-colors">Cancel</button>
                    <button onClick={() => regenerate('tailoredCV', cvFeedback)} disabled={regenerating || !cvFeedback.trim()} className="text-xs px-3 py-1.5 rounded bg-zinc-900 text-white hover:bg-zinc-700 disabled:opacity-40 transition-colors">
                      {regenerating ? 'Regenerating...' : 'Regenerate'}
                    </button>
                  </>
                )}
                {markingCV && (
                  <>
                    <button onClick={() => setMarkingCV(false)} disabled={saving} className="text-xs px-3 py-1.5 rounded border border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50 disabled:opacity-40 transition-colors">Cancel</button>
                    <button onClick={() => saveSubmitted('submittedCV', submittedCVDraft)} disabled={saving} className="text-xs px-3 py-1.5 rounded bg-green-700 text-white hover:bg-green-800 disabled:opacity-40 transition-colors">
                      {saving ? 'Saving...' : 'Save submitted version'}
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="p-5">
              {redoingCV && (
                <div className="mb-4 space-y-2">
                  <p className="text-xs text-zinc-500">What should be different? Be specific — the more context you give, the better the redo.</p>
                  <textarea
                    value={cvFeedback}
                    onChange={e => setCvFeedback(e.target.value)}
                    placeholder="e.g. The emphasis on X is wrong — this role is more about Y. Also the opening summary feels too generic."
                    className="w-full h-24 text-sm text-zinc-800 border border-zinc-200 rounded-lg p-3 focus:outline-none focus:border-zinc-400 resize-none"
                    autoFocus
                    disabled={regenerating}
                  />
                  {regenerating && (
                    <div className="flex items-center gap-2 text-xs text-zinc-400">
                      <svg className="animate-spin h-3 w-3" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Regenerating CV...
                    </div>
                  )}
                </div>
              )}

              {markingCV && (
                <div className="mb-4 space-y-2">
                  <p className="text-xs text-zinc-500">Paste or edit the version you actually applied with. This is what the tool will learn from.</p>
                  <textarea
                    value={submittedCVDraft}
                    onChange={e => setSubmittedCVDraft(e.target.value)}
                    className="w-full min-h-[400px] text-sm text-zinc-800 border border-zinc-200 rounded-lg p-3 focus:outline-none focus:border-zinc-400 resize-none font-sans leading-relaxed"
                    autoFocus
                  />
                </div>
              )}

              {!markingCV && (
                editingCV ? (
                  <textarea
                    value={cvDraft}
                    onChange={e => setCvDraft(e.target.value)}
                    className="w-full min-h-[600px] text-sm text-zinc-800 font-sans leading-relaxed focus:outline-none resize-none"
                    autoFocus
                  />
                ) : (
                  <pre className="whitespace-pre-wrap text-sm text-zinc-800 font-sans leading-relaxed">
                    {app.output.tailoredCV}
                  </pre>
                )
              )}
            </div>
          </>
        )}

        {/* ── Cover letter tab ─────────────────────────────────────────── */}
        {activeTab === 'cover' && (
          <>
            <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-100">
              <div className="flex items-center gap-2">
                <p className="text-xs text-zinc-500 font-medium uppercase tracking-wide">Cover Letter</p>
                {app.output.submittedCoverLetter && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-green-50 text-green-700 border border-green-100">
                    submitted version saved
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                {!editingCover && !redoingCover && !markingCover && (
                  <>
                    <CopyButton text={app.output.coverLetter} />
                    <button
                      onClick={() => { setRedoingCover(true); setCoverFeedback('') }}
                      className="text-xs px-3 py-1.5 rounded border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 transition-colors"
                    >
                      Redo
                    </button>
                    <button
                      onClick={() => { setCoverDraft(app.output.coverLetter); setEditingCover(true) }}
                      className="text-xs px-3 py-1.5 rounded border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => {
                        setSubmittedCoverDraft(app.output.submittedCoverLetter ?? app.output.coverLetter)
                        setMarkingCover(true)
                      }}
                      className="text-xs px-3 py-1.5 rounded border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 transition-colors"
                    >
                      {app.output.submittedCoverLetter ? 'Update submitted' : 'Mark as submitted'}
                    </button>
                  </>
                )}
                {editingCover && (
                  <>
                    <button onClick={() => setEditingCover(false)} className="text-xs px-3 py-1.5 rounded border border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50 transition-colors">Cancel</button>
                    <button onClick={() => saveContent('coverLetter', coverDraft)} disabled={saving} className="text-xs px-3 py-1.5 rounded bg-zinc-900 text-white hover:bg-zinc-700 disabled:opacity-40 transition-colors">
                      {saving ? 'Saving...' : 'Save version'}
                    </button>
                  </>
                )}
                {redoingCover && (
                  <>
                    <button onClick={() => setRedoingCover(false)} disabled={regenerating} className="text-xs px-3 py-1.5 rounded border border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50 disabled:opacity-40 transition-colors">Cancel</button>
                    <button onClick={() => regenerate('coverLetter', coverFeedback)} disabled={regenerating || !coverFeedback.trim()} className="text-xs px-3 py-1.5 rounded bg-zinc-900 text-white hover:bg-zinc-700 disabled:opacity-40 transition-colors">
                      {regenerating ? 'Regenerating...' : 'Regenerate'}
                    </button>
                  </>
                )}
                {markingCover && (
                  <>
                    <button onClick={() => setMarkingCover(false)} disabled={saving} className="text-xs px-3 py-1.5 rounded border border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50 disabled:opacity-40 transition-colors">Cancel</button>
                    <button onClick={() => saveSubmitted('submittedCoverLetter', submittedCoverDraft)} disabled={saving} className="text-xs px-3 py-1.5 rounded bg-green-700 text-white hover:bg-green-800 disabled:opacity-40 transition-colors">
                      {saving ? 'Saving...' : 'Save submitted version'}
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="p-5">
              {redoingCover && (
                <div className="mb-4 space-y-2">
                  <p className="text-xs text-zinc-500">What should be different? Be specific — the more context you give, the better the redo.</p>
                  <textarea
                    value={coverFeedback}
                    onChange={e => setCoverFeedback(e.target.value)}
                    placeholder="e.g. The opening is too vague. Lead with the newsletter growth story instead. And the last paragraph feels generic."
                    className="w-full h-24 text-sm text-zinc-800 border border-zinc-200 rounded-lg p-3 focus:outline-none focus:border-zinc-400 resize-none"
                    autoFocus
                    disabled={regenerating}
                  />
                  {regenerating && (
                    <div className="flex items-center gap-2 text-xs text-zinc-400">
                      <svg className="animate-spin h-3 w-3" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Regenerating cover letter...
                    </div>
                  )}
                </div>
              )}

              {markingCover && (
                <div className="mb-4 space-y-2">
                  <p className="text-xs text-zinc-500">Paste or edit the version you actually applied with. This is what the tool will learn from.</p>
                  <textarea
                    value={submittedCoverDraft}
                    onChange={e => setSubmittedCoverDraft(e.target.value)}
                    className="w-full min-h-[200px] text-sm text-zinc-800 border border-zinc-200 rounded-lg p-3 focus:outline-none focus:border-zinc-400 resize-none font-sans leading-relaxed"
                    autoFocus
                  />
                </div>
              )}

              {!markingCover && (
                editingCover ? (
                  <textarea
                    value={coverDraft}
                    onChange={e => setCoverDraft(e.target.value)}
                    className="w-full min-h-[300px] text-sm text-zinc-800 font-sans leading-relaxed focus:outline-none resize-none"
                    autoFocus
                  />
                ) : (
                  <pre className="whitespace-pre-wrap text-sm text-zinc-800 font-sans leading-relaxed">
                    {app.output.coverLetter}
                  </pre>
                )
              )}
            </div>
          </>
        )}

        {/* ── Analysis tab ─────────────────────────────────────────────── */}
        {activeTab === 'analysis' && (
          <>
            <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-100">
              <p className="text-xs text-zinc-500 font-medium uppercase tracking-wide">Analysis</p>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <p className="text-sm font-semibold text-zinc-800 mb-2">Key match points</p>
                <ul className="space-y-1.5">
                  {app.output.keyMatchPoints.map((point, i) => (
                    <li key={i} className="flex gap-2 text-sm text-zinc-600">
                      <span className="text-green-500 mt-0.5">✓</span>
                      {point}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="pt-3 border-t border-zinc-100">
                <p className="text-sm font-semibold text-zinc-800 mb-1">Tailoring notes</p>
                <p className="text-sm text-zinc-500 leading-relaxed">{app.output.tailoringNotes}</p>
              </div>
            </div>
          </>
        )}

        {/* ── Interview prep tab ───────────────────────────────────────── */}
        {activeTab === 'prep' && (
          <div className="p-5">
            {loadingPrep ? (
              <div className="flex items-center gap-2 text-sm text-zinc-400">
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Generating interview prep...
              </div>
            ) : prep ? (
              <div className="space-y-6">
                <div>
                  <p className="text-sm font-semibold text-zinc-800 mb-3">Key talking points</p>
                  <ul className="space-y-2">
                    {prep.talkingPoints.map((point, i) => (
                      <li key={i} className="flex gap-2 text-sm text-zinc-600">
                        <span className="text-blue-500 font-medium mt-0.5">{i + 1}.</span>
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="border-t border-zinc-100 pt-5">
                  <p className="text-sm font-semibold text-zinc-800 mb-3">Likely questions</p>
                  <div className="space-y-4">
                    {prep.questions.map((q, i) => (
                      <div key={i} className="rounded-lg bg-zinc-50 p-4">
                        <p className="text-sm font-medium text-zinc-900">{q.q}</p>
                        <p className="mt-1.5 text-sm text-zinc-500 italic">{q.hint}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        )}

      </div>
    </div>
  )
}

// ─── Match score card ──────────────────────────────────────────────────────────

const LABEL_CONFIG = {
  strong: { text: 'Strong match', bg: 'bg-green-50', border: 'border-green-100', score: 'text-green-700', badge: 'bg-green-100 text-green-700' },
  good:   { text: 'Good match',   bg: 'bg-blue-50',  border: 'border-blue-100',  score: 'text-blue-700',  badge: 'bg-blue-100 text-blue-700'  },
  partial:{ text: 'Partial match',bg: 'bg-amber-50', border: 'border-amber-100', score: 'text-amber-700', badge: 'bg-amber-100 text-amber-700' },
  weak:   { text: 'Weak match',   bg: 'bg-red-50',   border: 'border-red-100',   score: 'text-red-700',   badge: 'bg-red-100 text-red-700'    },
}

const STATUS_ICON = {
  met:     <span className="text-green-500 mt-0.5 shrink-0">✓</span>,
  partial: <span className="text-amber-500 mt-0.5 shrink-0">~</span>,
  unmet:   <span className="text-red-400 mt-0.5 shrink-0">✗</span>,
}

function categoryColor(score: number) {
  if (score >= 75) return { bar: 'bg-green-400', text: 'text-green-700' }
  if (score >= 50) return { bar: 'bg-amber-400', text: 'text-amber-700' }
  return { bar: 'bg-red-400', text: 'text-red-600' }
}

function CategoryBar({ cat }: { cat: CategoryScore }) {
  const { bar, text } = categoryColor(cat.score)
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-zinc-600 font-medium truncate">{cat.category}</span>
        <span className={`text-xs font-bold tabular-nums shrink-0 ${text}`}>{cat.score}</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-black/8 overflow-hidden">
        <div className={`h-full rounded-full ${bar} transition-all`} style={{ width: `${cat.score}%` }} />
      </div>
      <p className="text-xs text-zinc-400 leading-snug">{cat.rationale}</p>
    </div>
  )
}

function MatchScoreCard({ score, expanded, onToggle }: { score: MatchScore; expanded: boolean; onToggle: () => void }) {
  const cfg = LABEL_CONFIG[score.label]

  return (
    <div className={`rounded-xl border ${cfg.border} ${cfg.bg} overflow-hidden`}>
      {/* Summary row */}
      <div className="flex items-start gap-4 px-4 pt-4 pb-3">
        <div className="flex items-baseline gap-1 shrink-0">
          <span className={`text-3xl font-bold tabular-nums ${cfg.score}`}>{score.overall}</span>
          <span className={`text-xs font-medium ${cfg.score} opacity-60`}>/100</span>
        </div>
        <div className="flex-1 min-w-0">
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${cfg.badge}`}>{cfg.text}</span>
          <p className="text-xs text-zinc-500 mt-1.5 leading-relaxed">{score.summary}</p>
        </div>
      </div>

      {/* Category bars — always visible */}
      {score.categories?.length > 0 && (
        <div className="px-4 pb-3 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
          {score.categories.map((cat, i) => (
            <CategoryBar key={i} cat={cat} />
          ))}
        </div>
      )}

      {/* Gaps */}
      {score.gaps.length > 0 && (
        <div className="px-4 pb-3 flex flex-wrap gap-1.5">
          {score.gaps.map((gap, i) => (
            <span key={i} className="text-xs px-2 py-1 rounded-lg bg-white border border-red-100 text-red-600 leading-snug">
              {gap}
            </span>
          ))}
        </div>
      )}

      {/* Toggle */}
      <div className="px-4 pb-3">
        <button
          onClick={onToggle}
          className="text-xs text-zinc-400 hover:text-zinc-600 transition-colors"
        >
          {expanded ? 'Hide per-requirement breakdown ↑' : 'Show per-requirement breakdown ↓'}
        </button>
      </div>

      {/* Expandable requirements breakdown */}
      {expanded && score.requirements.length > 0 && (
        <div className="border-t border-white/60 px-4 py-3 space-y-2.5">
          {score.requirements.map((req, i) => (
            <div key={i} className="flex gap-2">
              {STATUS_ICON[req.status]}
              <div className="min-w-0">
                <p className="text-xs font-medium text-zinc-700">{req.requirement}</p>
                {req.evidence
                  ? <p className="text-xs text-zinc-400 mt-0.5 italic">{req.evidence}</p>
                  : <p className="text-xs text-red-400 mt-0.5">Not evidenced in profile</p>
                }
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
