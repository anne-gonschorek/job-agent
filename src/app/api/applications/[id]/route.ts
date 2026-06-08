import { NextResponse } from 'next/server'
import { getApplication, saveApplication, deleteApplication } from '@/lib/storage'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const app = getApplication(id)
  if (!app) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ application: app })
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const app = getApplication(id)
  if (!app) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const body = await req.json()
  const updated = { ...app, ...body, updatedAt: new Date().toISOString() }
  saveApplication(updated)
  return NextResponse.json({ application: updated })
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  deleteApplication(id)
  return NextResponse.json({ ok: true })
}
