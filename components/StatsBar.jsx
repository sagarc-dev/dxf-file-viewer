'use client'

import { useMemo } from 'react'

const TYPE_LABELS = {
  LINE:     { label: 'Lines',     color: '#4f7cff' },
  CIRCLE:   { label: 'Circles',   color: '#34d399' },
  ARC:      { label: 'Arcs',      color: '#fbbf24' },
  POLYLINE: { label: 'Polylines', color: '#f87171' },
  ELLIPSE:  { label: 'Ellipses',  color: '#a78bfa' },
  TEXT:     { label: 'Text',      color: '#38bdf8' },
}

export default function StatsBar({ entities, visibleLayers }) {
  const counts = useMemo(() => {
    if (!entities) return {}
    const result = {}
    for (const e of entities.filter(e => visibleLayers.has(e.layer))) {
      result[e.type] = (result[e.type] ?? 0) + 1
    }
    return result
  }, [entities, visibleLayers])

  const total = Object.values(counts).reduce((a, b) => a + b, 0)
  const types = Object.keys(counts).filter(t => TYPE_LABELS[t])
  if (!types.length) return null

  return (
    <div className="flex items-center gap-4 px-4 py-1.5 border-t border-border bg-surface/80 shrink-0 overflow-x-auto">
      <span className="text-text-dim font-mono text-xs shrink-0">{total.toLocaleString()} visible</span>
      <div className="w-px h-3 bg-border shrink-0" />
      {types.map(type => {
        const meta = TYPE_LABELS[type]
        return (
          <div key={type} className="flex items-center gap-1.5 shrink-0">
            <div className="w-2 h-2 rounded-full" style={{ background: meta.color }} />
            <span className="font-mono text-xs text-text-dim">
              {meta.label} <span className="text-text">{counts[type].toLocaleString()}</span>
            </span>
          </div>
        )
      })}
    </div>
  )
}
