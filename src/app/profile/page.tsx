'use client'

import { useState, useRef, useEffect } from 'react'
import type { UserProfile } from '@/lib/types'

type Step = 'upload' | 'review'

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [step, setStep] = useState<Step>('upload')
  const [rawText, setRawText] = useState('')
  const [parsing, setParsing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetch('/api/profile')
      .then(r => r.json())
      .then(d => {
        if (d.profile) {
          setProfile(d.profile)
          setStep('review')
        }
      })
  }, [])

  const handleFile = async (file: File) => {
    setParsing(true)
    setError('')
    try {
      const form = new FormData()
      form.append('file', file)
      const res = await fetch('/api/parse-cv', { method: 'POST', body: form })
      const data = await res.json()
      if (data.error) { setError(data.error); return }
      setRawText(data.rawText)
      setProfile({ ...data.parsed, rawCV: data.rawText, updatedAt: new Date().toISOString() })
      setStep('review')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong uploading the CV')
    } finally {
      setParsing(false)
    }
  }

  const handleText = async () => {
    if (!rawText.trim()) return
    setParsing(true)
    setError('')
    try {
      const form = new FormData()
      form.append('text', rawText)
      const res = await fetch('/api/parse-cv', { method: 'POST', body: form })
      const data = await res.json()
      if (data.error) { setError(data.error); return }
      setProfile({ ...data.parsed, rawCV: rawText, updatedAt: new Date().toISOString() })
      setStep('review')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong parsing the CV')
    } finally {
      setParsing(false)
    }
  }

  const handleSave = async () => {
    if (!profile) return
    setSaving(true)
    await fetch('/api/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rawCV: profile.rawCV }),
    })
    setSaving(false)
  }

  if (step === 'upload') {
    return (
      <div className="max-w-2xl space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900">Your Profile</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Upload your CV once. The agent uses it as the base for every application.
          </p>
        </div>

        {/* File drop zone */}
        <div
          className="rounded-xl border-2 border-dashed border-zinc-300 bg-white p-8 text-center cursor-pointer hover:border-zinc-400 transition-colors"
          onClick={() => fileRef.current?.click()}
          onDragOver={e => e.preventDefault()}
          onDrop={e => {
            e.preventDefault()
            const file = e.dataTransfer.files[0]
            if (file) handleFile(file)
          }}
        >
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.txt,.doc,.docx"
            className="hidden"
            onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])}
          />
          <p className="text-sm font-medium text-zinc-700">
            {parsing ? 'Parsing your CV...' : 'Drop your CV here or click to upload'}
          </p>
          <p className="mt-1 text-xs text-zinc-400">PDF, TXT supported</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-zinc-200" />
          <span className="text-xs text-zinc-400">or paste text</span>
          <div className="h-px flex-1 bg-zinc-200" />
        </div>

        <textarea
          value={rawText}
          onChange={e => setRawText(e.target.value)}
          placeholder="Paste your CV text here..."
          rows={10}
          className="w-full rounded-xl border border-zinc-200 bg-white p-4 text-sm text-zinc-800 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900 resize-none"
        />

        {error && <p className="text-sm text-red-500">{error}</p>}

        <button
          onClick={handleText}
          disabled={!rawText.trim() || parsing}
          className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-40 transition-colors"
        >
          {parsing ? 'Parsing...' : 'Parse CV'}
        </button>
      </div>
    )
  }

  if (!profile) return null

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900">Your Profile</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Last updated {new Date(profile.updatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setStep('upload')}
            className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm text-zinc-600 hover:bg-zinc-50 transition-colors"
          >
            Re-upload CV
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="rounded-lg bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-40 transition-colors"
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>

      {/* Basic info */}
      <Section title="Basic Information">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Name" value={profile.name} onChange={v => setProfile({ ...profile, name: v })} />
          <Field label="Email" value={profile.email} onChange={v => setProfile({ ...profile, email: v })} />
          <Field label="Phone" value={profile.phone ?? ''} onChange={v => setProfile({ ...profile, phone: v })} />
          <Field label="Location" value={profile.location ?? ''} onChange={v => setProfile({ ...profile, location: v })} />
          <Field label="LinkedIn" value={profile.linkedin ?? ''} onChange={v => setProfile({ ...profile, linkedin: v })} />
        </div>
      </Section>

      {/* Summary */}
      <Section title="Summary">
        <textarea
          value={profile.summary}
          onChange={e => setProfile({ ...profile, summary: e.target.value })}
          rows={4}
          className="w-full rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-sm text-zinc-800 focus:outline-none focus:ring-2 focus:ring-zinc-900 resize-none"
        />
      </Section>

      {/* Experience */}
      <Section title="Experience">
        <div className="space-y-4">
          {profile.experience.map((exp, i) => (
            <div key={i} className="rounded-lg border border-zinc-100 bg-zinc-50 p-4 space-y-2">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-medium text-sm text-zinc-900">{exp.role}</p>
                  <p className="text-sm text-zinc-500">{exp.company} · {exp.startDate} – {exp.current ? 'Present' : (exp.endDate ?? '')}</p>
                </div>
              </div>
              <ul className="space-y-1">
                {exp.achievements.map((a, j) => (
                  <li key={j} className="text-sm text-zinc-600">• {a}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      {/* Skills */}
      <Section title="Skills">
        <div className="flex flex-wrap gap-2">
          {profile.skills.map((skill, i) => (
            <span key={i} className="rounded-full bg-zinc-100 px-3 py-1 text-xs text-zinc-700">{skill}</span>
          ))}
        </div>
      </Section>

      {/* Voice profile */}
      {profile.voiceNotes && (
        <Section title="Voice Profile">
          <p className="text-sm text-zinc-600 leading-relaxed">{profile.voiceNotes}</p>
          <p className="mt-2 text-xs text-zinc-400">Auto-updated as you create more applications.</p>
        </Section>
      )}
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-white border border-zinc-100 p-5 space-y-3">
      <h2 className="text-sm font-semibold text-zinc-900">{title}</h2>
      {children}
    </div>
  )
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-1">
      <label className="text-xs text-zinc-500">{label}</label>
      <input
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-sm text-zinc-800 focus:outline-none focus:ring-2 focus:ring-zinc-900"
      />
    </div>
  )
}
