import { NextResponse } from 'next/server'
import { getApplication, getProfile, saveApplication } from '@/lib/storage'
import { regenerateSection } from '@/lib/claude'

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const app = getApplication(id)
  if (!app) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const profile = getProfile()
  if (!profile) return NextResponse.json({ error: 'No profile found' }, { status: 400 })

  const { field, feedback } = await req.json() as {
    field: 'tailoredCV' | 'coverLetter'
    feedback: string
  }

  if (!field || !feedback?.trim()) {
    return NextResponse.json({ error: 'field and feedback are required' }, { status: 400 })
  }

  const currentContent = field === 'tailoredCV'
    ? app.output.tailoredCV
    : app.output.coverLetter

  const newContent = await regenerateSection(
    profile,
    app.jobAd,
    field,
    currentContent,
    feedback
  )

  const updated = {
    ...app,
    output: { ...app.output, [field]: newContent },
    updatedAt: new Date().toISOString(),
  }

  saveApplication(updated)
  return NextResponse.json({ application: updated, content: newContent })
}
