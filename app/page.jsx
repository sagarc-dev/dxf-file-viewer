'use client'

import { useState, useMemo } from 'react'
import dynamic from 'next/dynamic'
import FileUploader from '@/components/FileUploader'
import BomTable from '@/components/BomTable'
import LayerPanel from '@/components/LayerPanel'
import StatsBar from '@/components/StatsBar'
import ErrorBoundary from '@/components/ErrorBoundary'
import ThemeToggle from '@/components/ThemeToggle'

const DxfViewer = dynamic(() => import('@/components/DxfViewer'), { ssr: false })

const LAYER_COLORS = [
  '#4f7cff', '#34d399', '#fbbf24', '#f87171',
  '#a78bfa', '#38bdf8', '#fb923c', '#e879f9',
]

const TABS = ['viewer', 'bom']

export default function Home() {
  const [dxfData, setDxfData] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const [visibleLayers, setVisibleLayers] = useState(new Set())
  const [activeTab, setActiveTab] = useState('viewer')
  const [fileName, setFileName] = useState(null)

  const layerColorMap = useMemo(() => {
    if (!dxfData?.layers) return {}
    return Object.fromEntries(
      dxfData.layers.map((l, i) => [l, LAYER_COLORS[i % LAYER_COLORS.length]])
    )
  }, [dxfData?.layers])

  const handleParsed = (data) => {
    setDxfData(data)
    setFileName(data.fileName)
    setVisibleLayers(new Set(data.layers))
    setActiveTab('viewer')
  }

  const handleReset = () => {
    setDxfData(null)
    setError(null)
    setFileName(null)
    setVisibleLayers(new Set())
  }

  const toggleLayer = (layer) => {
    setVisibleLayers(prev => {
      const next = new Set(prev)
      next.has(layer) ? next.delete(layer) : next.add(layer)
      return next
    })
  }

  const loadSample = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/sample.dxf')
      if (!res.ok) throw new Error('Could not load sample file. Run: npm run generate-sample')
      const blob = await res.blob()
      const form = new FormData()
      form.append('file', blob, 'sample.dxf')
      const parseRes = await fetch('/api/parse-dxf', { method: 'POST', body: form })
      const json = await parseRes.json()
      if (!parseRes.ok) throw new Error(json.error ?? 'Parse failed')
      handleParsed(json)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Landing
  if (!dxfData) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4 py-16">
        <div className="absolute top-4 right-4">
          <ThemeToggle />
        </div>
        <div className="mb-10 text-center">
          <div className="inline-flex items-center gap-2 mb-6 px-3 py-1.5 rounded-full border border-accent/30 bg-accent/5">
            <div className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
            <span className="text-accent font-mono text-xs">No API key required</span>
          </div>
          <h1 className="text-4xl font-semibold text-text tracking-tight mb-3">DXF Viewer</h1>
          <p className="text-text-dim text-base max-w-md">
            View AutoCAD drawings and extract Bill of Materials from DXF files — free, no Autodesk account needed.
          </p>
        </div>

        <div className="w-full max-w-lg">
          <FileUploader
            onParsed={handleParsed}
            onError={setError}
            loading={loading}
            setLoading={setLoading}
          />
          <div className="mt-3 text-center">
            <button
              onClick={loadSample}
              disabled={loading}
              className="text-xs text-text-dim hover:text-accent transition-colors disabled:opacity-40 font-mono"
            >
              ↗ Load sample drawing (base plate assembly with BOM)
            </button>
          </div>
          {error && (
            <div className="mt-4 flex items-start gap-2 p-3 rounded-lg border border-red-900/50 bg-red-950/20">
              <svg className="text-red-400 shrink-0 mt-0.5" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                <circle cx="7" cy="7" r="6"/><path d="M7 4v3M7 10h.01"/>
              </svg>
              <p className="text-red-400 text-sm font-mono">{error}</p>
            </div>
          )}
        </div>

        <div className="mt-14 grid grid-cols-3 gap-6 max-w-lg w-full">
          {[
            { icon: '⬡', label: 'Entity rendering', desc: 'Lines, arcs, circles, polylines, text' },
            { icon: '⊞', label: 'Layer control', desc: 'Toggle individual layers on and off' },
            { icon: '↓', label: 'BOM export', desc: 'Download block references as CSV' },
          ].map(f => (
            <div key={f.label} className="bg-surface border border-border rounded-xl p-4">
              <div className="text-xl mb-2">{f.icon}</div>
              <p className="text-text text-sm font-medium mb-1">{f.label}</p>
              <p className="text-text-dim text-xs">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    )
  }

  // Viewer
  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <header className="flex items-center gap-4 px-4 h-12 border-b border-border bg-surface shrink-0">
        <button onClick={handleReset} className="flex items-center gap-1.5 text-text-dim hover:text-text transition-colors">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M2 7h10M5 4L2 7l3 3"/>
          </svg>
          <span className="text-xs font-mono">Back</span>
        </button>

        <div className="w-px h-4 bg-border" />

        <div className="flex items-center gap-2 flex-1 min-w-0">
          <svg className="text-accent shrink-0" width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M2 1.5h7l2 2V12H2z"/><path d="M9 1.5V3.5H11"/>
          </svg>
          <span className="font-mono text-xs text-text truncate">{fileName}</span>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <Pill value={dxfData.entityCount.toLocaleString()} label="entities" />
          <Pill value={dxfData.layers.length} label="layers" />
          <Pill value={dxfData.bom.length} label="blocks" />
        </div>

        <div className="flex rounded-lg border border-border overflow-hidden">
          {TABS.map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1 text-xs font-mono capitalize transition-colors ${
                activeTab === tab ? 'bg-accent text-white' : 'text-text-dim hover:text-text hover:bg-panel'
              }`}
            >
              {tab}
              {tab === 'bom' && dxfData.bom.length > 0 && (
                <span className="ml-1.5 px-1 rounded text-[10px] bg-accent/20 text-accent">
                  {dxfData.bom.length}
                </span>
              )}
            </button>
          ))}
        </div>
        
        <div className="w-px h-4 bg-border ml-2" />
        <ThemeToggle />
      </header>

      <div className="flex-1 flex overflow-hidden">
        <aside className="w-48 shrink-0 border-r border-border bg-surface flex flex-col overflow-hidden">
          <LayerPanel
            layers={dxfData.layers}
            visibleLayers={visibleLayers}
            onToggle={toggleLayer}
            layerColorMap={layerColorMap}
          />
        </aside>

        <main className="flex-1 flex flex-col overflow-hidden">
          <ErrorBoundary>
            {activeTab === 'viewer' ? (
              <>
                <div className="flex-1 overflow-hidden relative">
                  <DxfViewer
                    entities={dxfData.entities}
                    bounds={dxfData.bounds}
                    visibleLayers={visibleLayers}
                    layerColorMap={layerColorMap}
                  />
                </div>
                <StatsBar entities={dxfData.entities} visibleLayers={visibleLayers} />
              </>
            ) : (
              <BomTable bom={dxfData.bom} />
            )}
          </ErrorBoundary>
        </main>
      </div>
    </div>
  )
}

function Pill({ value, label }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="font-mono text-xs text-text">{value}</span>
      <span className="font-mono text-xs text-text-dim">{label}</span>
    </div>
  )
}
