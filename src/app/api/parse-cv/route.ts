import { NextResponse } from 'next/server'
import { parseCV } from '@/lib/claude'

export async function POST(request: Request) {
  try {
    const formData = await request.formData()
    const text = formData.get('text') as string | null
    const file = formData.get('file') as File | null

    let rawText = ''

    if (text) {
      rawText = text
    } else if (file) {
      if (file.type === 'application/pdf') {
        const buffer = Buffer.from(await file.arrayBuffer())
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const { PDFParse } = require('pdf-parse')
        const parser = new PDFParse({ data: buffer })
        const data = await parser.getText()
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
  } catch (err) {
    console.error('[parse-cv] error:', err)
    const message = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json({ error: `Failed to parse CV: ${message}` }, { status: 500 })
  }
}
