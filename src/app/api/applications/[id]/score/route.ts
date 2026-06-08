import { NextResponse } from 'next/server'
import { getApplication, getProfile, saveApplication } from '@/lib/storage'
import { scoreApplication } from '@/lib/claude'

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const app = getApplication(id)
  if (!app) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const profile = getProfile()
  if (!profile) return NextResponse.json({ error: 'No profile found' }, { status: 400 })

  const matchScore = await scoreApplication(profile, app.jobAd)

  const updated = {
    ...app,
    output: { ...app.output, matchScore },
    updatedAt: new Date().toISOString(),
  }

  saveApplication(updated)
  return NextResponse.json({ application: updated, matchScore })
}
