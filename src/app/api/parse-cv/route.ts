import { NextResponse } from 'next/server'
import { parseCV } from '@/lib/claude'

export async function POST(request: Request) {
  const formData = await request.formData()
  const text = formData.get('text') as string | null
  const file = formData.get('file') as File | null

  let rawText = ''

  if (text) {
    rawText = text
  } else if (file) {
    // For PDF: extract text server-side
    if (file.type === 'application/pdf') {
      const buffer = Buffer.from(await file.arrayBuffer())
      // Dynamic import to avoid Next.js build issues with pdf-parse
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const pdfParse = (await import('pdf-parse')) as any
      const data = await (pdfParse.default ?? pdfParse)(buffer)
      rawText = data.text
    } else {
      rawText = await file.text()
    }
  }

  if (!rawText.trim()) {
    return NextResponse.json({ error: 'No text provided' }, { status: 400 })
  }

  const parsed = await parseCV(rawText)
  return NextResponse.json({ parsed, rawText })
}
