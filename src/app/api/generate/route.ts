import { NextResponse } from 'next/server'
import { v4 as uuidv4 } from 'uuid'
import { getProfile, saveApplication, getApplications } from '@/lib/storage'
import { analyseJobAd, generateApplication, scoreApplication, updateVoiceNotes } from '@/lib/claude'
import type { Application } from '@/lib/types'

export async function POST(request: Request) {
  const { jobAdText } = await request.json() as { jobAdText: string }

  const profile = getProfile()
  if (!profile) {
    return NextResponse.json({ error: 'No profile found. Upload your CV first.' }, { status: 400 })
  }

  const [jobMeta, output, matchScore] = await Promise.all([
    analyseJobAd(jobAdText),
    generateApplication(profile, { rawText: jobAdText }),
    scoreApplication(profile, { rawText: jobAdText }),
  ])

  const app: Application = {
    id: uuidv4(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    jobAd: { rawText: jobAdText, ...jobMeta },
    output: { ...output, matchScore },
    status: 'draft',
  }

  saveApplication(app)

  // After every 3 applications, refresh the voice profile.
  // Prefer submittedCoverLetter (what was actually sent) over the AI draft.
  const allApps = getApplications()
  if (allApps.length > 0 && allApps.length % 3 === 0) {
    const samples = allApps.slice(0, 6).map(a => ({
      coverLetter: a.output.submittedCoverLetter ?? a.output.coverLetter,
      tailoringNotes: a.output.tailoringNotes,
    }))
    updateVoiceNotes(profile, samples).then(voiceNotes => {
      const { saveProfile } = require('@/lib/storage')
      saveProfile({ ...profile, voiceNotes, updatedAt: new Date().toISOString() })
    })
  }

  return NextResponse.json({ application: app })
}
