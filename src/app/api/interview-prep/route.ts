import { NextResponse } from 'next/server'
import { getProfile, getApplications } from '@/lib/storage'
import { generateInterviewPrep } from '@/lib/claude'

export async function POST(request: Request) {
  const { applicationId } = await request.json() as { applicationId: string }

  const profile = getProfile()
  if (!profile) return NextResponse.json({ error: 'No profile' }, { status: 400 })

  const apps = getApplications()
  const app = apps.find(a => a.id === applicationId)
  if (!app) return NextResponse.json({ error: 'Application not found' }, { status: 404 })

  const previousCoverLetters = apps
    .filter(a => a.id !== applicationId)
    .slice(0, 3)
    .map(a => a.output.coverLetter)

  const prep = await generateInterviewPrep(profile, app.jobAd, previousCoverLetters)
  return NextResponse.json({ prep })
}
