import { NextResponse } from 'next/server'
import DxfParser from 'dxf-parser'
import { extractDxfData } from '@/lib/dxfParser'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const MAX_BYTES = 50 * 1024 * 1024

export async function POST(request) {
  try {
    const contentType = request.headers.get('content-type') ?? ''
    if (!contentType.includes('multipart/form-data')) {
      return NextResponse.json({ error: 'Expected multipart/form-data' }, { status: 400 })
    }

    const formData = await request.formData()
    const file = formData.get('file')

    if (!file || typeof file === 'string') {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 })
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: 'File too large (max 50 MB)' }, { status: 413 })
    }
    if (!file.name.toLowerCase().endsWith('.dxf')) {
      return NextResponse.json({ error: 'Only .dxf files are supported' }, { status: 415 })
    }

    const text = await file.text()

    const parser = new DxfParser()
    let dxf
    try {
      dxf = parser.parseSync(text)
    } catch (parseErr) {
      console.error('DXF parse error:', parseErr)
      return NextResponse.json(
        { error: 'Failed to parse DXF file. Make sure it is a valid ASCII DXF.' },
        { status: 422 }
      )
    }

    const data = extractDxfData(dxf)

    return NextResponse.json({
      ok: true,
      fileName: file.name,
      entityCount: data.entities.length,
      ...data,
    })
  } catch (err) {
    console.error('Unexpected error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
