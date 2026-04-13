'use client'

const LAYER_COLORS = ['#4f7cff','#34d399','#fbbf24','#f87171','#a78bfa','#38bdf8','#fb923c','#e879f9']

export default function LayerPanel({ layers, visibleLayers, onToggle, layerColorMap }) {
  const allVisible = layers.every(l => visibleLayers.has(l))
  const toggleAll = () => layers.forEach(l => (allVisible ? visibleLayers.has(l) : !visibleLayers.has(l)) && onToggle(l))

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
        <span className="text-text-dim text-xs font-mono uppercase tracking-widest">Layers</span>
        <button onClick={toggleAll} className="text-xs text-accent hover:text-text transition-colors">
          {allVisible ? 'Hide all' : 'Show all'}
        </button>
      </div>
      <div className="flex-1 overflow-y-auto py-2">
        {layers.map((layer, i) => {
          const color = layerColorMap[layer] ?? LAYER_COLORS[i % LAYER_COLORS.length]
          const visible = visibleLayers.has(layer)
          return (
            <button key={layer} onClick={() => onToggle(layer)}
              className={`w-full flex items-center gap-2.5 px-4 py-2 hover:bg-panel/60 transition-colors text-left ${visible ? '' : 'opacity-40'}`}>
              <div className="w-3 h-3 rounded-sm shrink-0 border" style={{ background: visible ? color : 'transparent', borderColor: color }} />
              <span className="font-mono text-xs text-text truncate flex-1">{layer}</span>
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${visible ? 'bg-green-500' : 'bg-muted'}`} />
            </button>
          )
        })}
      </div>
    </div>
  )
}
