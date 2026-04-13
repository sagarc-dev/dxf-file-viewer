'use client'

import { useRef, useState } from 'react'

export default function FileUploader({ onParsed, onError, loading, setLoading }) {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)

  const handleFile = async (file) => {
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.dxf')) {
      onError('Only .dxf files are supported.')
      return
    }
    setLoading(true)
    onError(null)
    const form = new FormData()
    form.append('file', file)
    try {
      const res = await fetch('/api/parse-dxf', { method: 'POST', body: form })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'Parse failed')
      onParsed(json)
    } catch (err) {
      onError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const onDrop = (e) => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files?.[0]) }
  const onDragOver = (e) => { e.preventDefault(); setDragging(true) }
  const onDragLeave = () => setDragging(false)
  const onChange = (e) => handleFile(e.target.files?.[0])

  return (
    <div
      onDrop={onDrop} onDragOver={onDragOver} onDragLeave={onDragLeave}
      onClick={() => !loading && inputRef.current?.click()}
      className={`
        relative flex flex-col items-center justify-center gap-4
        border-2 border-dashed rounded-xl p-12 cursor-pointer
        transition-all duration-200 select-none
        ${dragging ? 'border-accent bg-accent/5 scale-[1.01]' : 'border-border hover:border-muted hover:bg-surface'}
        ${loading ? 'pointer-events-none opacity-60' : ''}
      `}
    >
      <input ref={inputRef} type="file" accept=".dxf" className="hidden" onChange={onChange} />

      {loading ? (
        <>
          <div className="w-10 h-10 border-2 border-accent border-t-transparent rounded-full animate-spin" />
          <p className="text-text-dim font-mono text-sm">Parsing DXF file…</p>
        </>
      ) : (
        <>
          <div className="w-16 h-16 rounded-2xl bg-panel border border-border flex items-center justify-center">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <path d="M6 4h13l7 7v17H6V4z" stroke="#4f7cff" strokeWidth="1.5" strokeLinejoin="round"/>
              <path d="M19 4v7h7" stroke="#4f7cff" strokeWidth="1.5" strokeLinejoin="round"/>
              <path d="M11 20l5-5 5 5" stroke="#4f7cff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M16 15v8" stroke="#4f7cff" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </div>
          <div className="text-center">
            <p className="text-text font-medium text-base">Drop your DXF file here</p>
            <p className="text-text-dim text-sm mt-1">or <span className="text-accent underline underline-offset-2">click to browse</span></p>
          </div>
          <div className="flex items-center gap-2 mt-2">
            <span className="px-2 py-0.5 rounded bg-panel border border-border text-text-dim font-mono text-xs">.dxf</span>
            <span className="text-muted text-xs">Max 50 MB</span>
          </div>
        </>
      )}
    </div>
  )
}
