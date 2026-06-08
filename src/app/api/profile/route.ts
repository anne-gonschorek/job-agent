import { NextResponse } from 'next/server'
import { getProfile, saveProfile } from '@/lib/storage'
import { parseCV } from '@/lib/claude'
import type { UserProfile } from '@/lib/types'

export async function GET() {
  const profile = getProfile()
  return NextResponse.json({ profile })
}

export async function POST(request: Request) {
  const body = await request.json()
  const { rawCV } = body as { rawCV: string }

  const parsed = await parseCV(rawCV)
  const profile: UserProfile = {
    ...parsed,
    rawCV,
    updatedAt: new Date().toISOString(),
  }
  saveProfile(profile)
  return NextResponse.json({ profile })
}

export async function PATCH(request: Request) {
  const body = await request.json()
  const existing = getProfile()
  if (!existing) return NextResponse.json({ error: 'No profile found' }, { status: 404 })

  const updated: UserProfile = {
    ...existing,
    ...body,
    updatedAt: new Date().toISOString(),
  }
  saveProfile(updated)
  return NextResponse.json({ profile: updated })
}
