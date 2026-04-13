'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { useTheme } from 'next-themes'

const ACI_COLORS = {
  1: '#ff0000', 2: '#ffff00', 3: '#00ff00', 4: '#00ffff',
  5: '#0000ff', 6: '#ff00ff', 7: '#ffffff', 8: '#808080', 9: '#c0c0c0',
}

function aciToHex(n, isDark) { 
  if (n === 7) return isDark ? '#ffffff' : '#000000'
  return ACI_COLORS[n] ?? '#4f7cff' 
}

export default function DxfViewer({ entities, bounds, visibleLayers, layerColorMap }) {
  const { resolvedTheme } = useTheme()
  const canvasRef = useRef(null)
  const containerRef = useRef(null)
  const stateRef = useRef({ offsetX: 0, offsetY: 0, scale: 1 })
  const isDragging = useRef(false)
  const lastPos = useRef({ x: 0, y: 0 })
  const [initialized, setInitialized] = useState(false)
  const rafRef = useRef(null)

  const fitToCanvas = useCallback(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container || !entities?.length) return
    const w = container.clientWidth
    const h = container.clientHeight
    canvas.width = w
    canvas.height = h
    const dw = bounds.maxX - bounds.minX
    const dh = bounds.maxY - bounds.minY
    if (dw === 0 || dh === 0) return
    const padding = 40
    const scale = Math.min((w - padding * 2) / dw, (h - padding * 2) / dh)
    const cx = (bounds.minX + bounds.maxX) / 2
    const cy = (bounds.minY + bounds.maxY) / 2
    stateRef.current = { offsetX: w / 2 - cx * scale, offsetY: h / 2 + cy * scale, scale }
    setInitialized(true)
  }, [entities, bounds])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const { offsetX, offsetY, scale } = stateRef.current
    const isDark = resolvedTheme === 'dark'

    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = isDark ? '#0d0d0f' : '#f8fafc'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Grid
    const gridStep = pickGridStep(scale)
    const startX = Math.floor((-offsetX / scale) / gridStep) * gridStep
    const startY = Math.floor(((offsetY - canvas.height) / scale) / gridStep) * gridStep
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)'
    ctx.lineWidth = 1
    for (let x = startX; x < startX + canvas.width / scale + gridStep; x += gridStep) {
      const sx = offsetX + x * scale
      if (sx < 0 || sx > canvas.width) continue
      ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, canvas.height); ctx.stroke()
    }
    for (let y = startY; y < startY + canvas.height / scale + gridStep; y += gridStep) {
      const sy = offsetY - y * scale
      if (sy < 0 || sy > canvas.height) continue
      ctx.beginPath(); ctx.moveTo(0, sy); ctx.lineTo(canvas.width, sy); ctx.stroke()
    }

    if (!entities) return
    ctx.save()
    ctx.translate(offsetX, offsetY)
    ctx.scale(scale, -scale)

    for (const e of entities) {
      if (!visibleLayers.has(e.layer)) continue
      const color = e.color != null ? aciToHex(e.color, isDark) : (layerColorMap[e.layer] ?? '#4f7cff')
      ctx.strokeStyle = color
      ctx.fillStyle = color
      ctx.lineWidth = 1 / scale

      switch (e.type) {
        case 'LINE':
          ctx.beginPath(); ctx.moveTo(e.x1, e.y1); ctx.lineTo(e.x2, e.y2); ctx.stroke()
          break
        case 'CIRCLE':
          ctx.beginPath(); ctx.arc(e.cx, e.cy, e.r, 0, Math.PI * 2); ctx.stroke()
          break
        case 'ARC':
          ctx.beginPath()
          ctx.arc(e.cx, e.cy, e.r, e.startAngle * Math.PI / 180, e.endAngle * Math.PI / 180)
          ctx.stroke()
          break
        case 'ELLIPSE':
          ctx.save(); ctx.translate(e.cx, e.cy); ctx.rotate(e.rotation)
          ctx.beginPath(); ctx.ellipse(0, 0, e.rx, e.ry, 0, 0, Math.PI * 2); ctx.stroke()
          ctx.restore()
          break
        case 'POLYLINE':
          if (e.points.length < 2) break
          ctx.beginPath(); ctx.moveTo(e.points[0].x, e.points[0].y)
          for (let i = 1; i < e.points.length; i++) ctx.lineTo(e.points[i].x, e.points[i].y)
          if (e.closed) ctx.closePath()
          ctx.stroke()
          break
        case 'TEXT':
          ctx.save(); ctx.scale(1, -1)
          ctx.font = `${Math.max(e.height, 0.1)}px "JetBrains Mono", monospace`
          ctx.fillText(e.text, e.x, -e.y)
          ctx.restore()
          break
      }
    }
    ctx.restore()
  }, [entities, visibleLayers, layerColorMap, resolvedTheme])

  function pickGridStep(scale) {
    const raw = 60 / scale
    const mag = Math.pow(10, Math.floor(Math.log10(raw)))
    const n = raw / mag
    return n < 2 ? mag : n < 5 ? 2 * mag : 5 * mag
  }

  const requestDraw = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    rafRef.current = requestAnimationFrame(draw)
  }, [draw])

  useEffect(() => { fitToCanvas() }, [fitToCanvas])
  useEffect(() => { if (initialized) requestDraw() }, [initialized, requestDraw, visibleLayers, resolvedTheme])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const ro = new ResizeObserver(() => { fitToCanvas(); requestDraw() })
    ro.observe(container)
    return () => ro.disconnect()
  }, [fitToCanvas, requestDraw])

  const onMouseDown = (e) => {
    isDragging.current = true
    lastPos.current = { x: e.clientX, y: e.clientY }
    containerRef.current?.classList.add('panning')
  }
  const onMouseMove = (e) => {
    if (!isDragging.current) return
    stateRef.current.offsetX += e.clientX - lastPos.current.x
    stateRef.current.offsetY += e.clientY - lastPos.current.y
    lastPos.current = { x: e.clientX, y: e.clientY }
    requestDraw()
  }
  const onMouseUp = () => { isDragging.current = false; containerRef.current?.classList.remove('panning') }
  const onWheel = (e) => {
    e.preventDefault()
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const mx = e.clientX - rect.left
    const my = e.clientY - rect.top
    const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12
    const { offsetX, offsetY, scale } = stateRef.current
    const newScale = Math.min(Math.max(scale * factor, 0.001), 5000)
    stateRef.current = {
      scale: newScale,
      offsetX: mx - (mx - offsetX) * (newScale / scale),
      offsetY: my - (my - offsetY) * (newScale / scale),
    }
    requestDraw()
  }

  return (
    <div className="relative w-full h-full canvas-container" ref={containerRef}>
      <canvas
        ref={canvasRef} className="w-full h-full"
        onMouseDown={onMouseDown} onMouseMove={onMouseMove}
        onMouseUp={onMouseUp} onMouseLeave={onMouseUp} onWheel={onWheel}
      />
      <div className="absolute bottom-4 right-4 flex flex-col gap-2">
        <button onClick={() => { fitToCanvas(); requestDraw() }}
          className="w-8 h-8 bg-panel border border-border rounded-lg flex items-center justify-center text-text-dim hover:text-text hover:border-muted transition-colors" title="Fit to screen">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M1 5V1h4M9 1h4v4M13 9v4H9M5 13H1V9"/>
          </svg>
        </button>
        <button onClick={() => { stateRef.current.scale *= 1.3; requestDraw() }}
          className="w-8 h-8 bg-panel border border-border rounded-lg flex items-center justify-center text-text-dim hover:text-text hover:border-muted transition-colors font-mono text-sm" title="Zoom in">+</button>
        <button onClick={() => { stateRef.current.scale /= 1.3; requestDraw() }}
          className="w-8 h-8 bg-panel border border-border rounded-lg flex items-center justify-center text-text-dim hover:text-text hover:border-muted transition-colors font-mono text-sm" title="Zoom out">−</button>
      </div>
      <div className="absolute bottom-4 left-4 text-text-dim font-mono text-xs opacity-50 pointer-events-none select-none">
        scroll to zoom · drag to pan
      </div>
    </div>
  )
}
