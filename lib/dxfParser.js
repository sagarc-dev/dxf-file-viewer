export function extractDxfData(dxf) {
  const entities = normalizeEntities(dxf)
  const layers = extractLayers(dxf, entities)
  const bom = extractBOM(dxf)
  const bounds = computeBounds(entities)
  return { entities, layers, bom, bounds }
}

function normalizeEntities(dxf) {
  if (!dxf.entities) return []
  const results = []

  for (const e of dxf.entities) {
    const layer = e.layer || '0'

    switch (e.type) {
      case 'LINE':
        results.push({
          type: 'LINE', layer,
          x1: e.vertices?.[0]?.x ?? e.start?.x ?? 0,
          y1: e.vertices?.[0]?.y ?? e.start?.y ?? 0,
          x2: e.vertices?.[1]?.x ?? e.end?.x ?? 0,
          y2: e.vertices?.[1]?.y ?? e.end?.y ?? 0,
          color: e.colorNumber ?? null,
        })
        break
      case 'CIRCLE':
        results.push({
          type: 'CIRCLE', layer,
          cx: e.center?.x ?? 0, cy: e.center?.y ?? 0, r: e.radius ?? 0,
          color: e.colorNumber ?? null,
        })
        break
      case 'ARC':
        results.push({
          type: 'ARC', layer,
          cx: e.center?.x ?? 0, cy: e.center?.y ?? 0, r: e.radius ?? 0,
          startAngle: e.startAngle ?? 0, endAngle: e.endAngle ?? 360,
          color: e.colorNumber ?? null,
        })
        break
      case 'LWPOLYLINE':
      case 'POLYLINE': {
        const pts = (e.vertices || []).map(v => ({ x: v.x ?? 0, y: v.y ?? 0 }))
        if (pts.length >= 2) {
          results.push({ type: 'POLYLINE', layer, points: pts, closed: e.shape ?? false, color: e.colorNumber ?? null })
        }
        break
      }
      case 'SPLINE': {
        const pts = (e.controlPoints || e.fitPoints || []).map(v => ({ x: v.x ?? 0, y: v.y ?? 0 }))
        if (pts.length >= 2) {
          results.push({ type: 'POLYLINE', layer, points: pts, closed: false, color: e.colorNumber ?? null })
        }
        break
      }
      case 'TEXT':
      case 'MTEXT':
        results.push({
          type: 'TEXT', layer,
          x: e.startPoint?.x ?? e.position?.x ?? 0,
          y: e.startPoint?.y ?? e.position?.y ?? 0,
          text: e.text ?? e.string ?? '',
          height: e.textHeight ?? e.height ?? 2.5,
          color: e.colorNumber ?? null,
        })
        break
      case 'ELLIPSE':
        results.push({
          type: 'ELLIPSE', layer,
          cx: e.center?.x ?? 0, cy: e.center?.y ?? 0,
          rx: Math.sqrt((e.majorAxisEndPoint?.x ?? 1) ** 2 + (e.majorAxisEndPoint?.y ?? 0) ** 2),
          ry: (e.axisRatio ?? 0.5) * Math.sqrt((e.majorAxisEndPoint?.x ?? 1) ** 2 + (e.majorAxisEndPoint?.y ?? 0) ** 2),
          rotation: Math.atan2(e.majorAxisEndPoint?.y ?? 0, e.majorAxisEndPoint?.x ?? 1),
          color: e.colorNumber ?? null,
        })
        break
      default:
        break
    }
  }
  return results
}

function extractLayers(dxf, entities) {
  const fromTables = Object.keys(dxf.tables?.layer?.layers ?? {})
  const fromEntities = [...new Set(entities.map(e => e.layer))]
  const all = [...new Set([...fromTables, ...fromEntities])].filter(Boolean)
  return all.length ? all : ['0']
}

function extractBOM(dxf) {
  if (!dxf.entities) return []
  const inserts = dxf.entities.filter(e => e.type === 'INSERT')
  if (!inserts.length) return []

  const blockMap = {}
  for (const ins of inserts) {
    const name = ins.name || 'UNKNOWN'
    if (!blockMap[name]) blockMap[name] = { blockName: name, count: 0, attributes: {} }
    blockMap[name].count++
    if (ins.attributes) {
      for (const [tag, val] of Object.entries(ins.attributes)) {
        if (!blockMap[name].attributes[tag]) blockMap[name].attributes[tag] = val
      }
    }
  }

  const blocks = dxf.blocks ?? {}
  for (const [blockName, block] of Object.entries(blocks)) {
    if (!blockMap[blockName]) continue
    const attdefs = (block.entities ?? []).filter(e => e.type === 'ATTDEF')
    for (const att of attdefs) {
      const tag = att.tag?.toUpperCase()
      if (tag && !blockMap[blockName].attributes[tag]) {
        blockMap[blockName].attributes[tag] = att.defaultValue ?? ''
      }
    }
  }

  return Object.values(blockMap).sort((a, b) => b.count - a.count)
}

function computeBounds(entities) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  const expand = (x, y) => {
    if (x < minX) minX = x; if (y < minY) minY = y
    if (x > maxX) maxX = x; if (y > maxY) maxY = y
  }
  for (const e of entities) {
    switch (e.type) {
      case 'LINE': expand(e.x1, e.y1); expand(e.x2, e.y2); break
      case 'CIRCLE': case 'ARC':
        expand(e.cx - e.r, e.cy - e.r); expand(e.cx + e.r, e.cy + e.r); break
      case 'ELLIPSE':
        expand(e.cx - e.rx, e.cy - e.ry); expand(e.cx + e.rx, e.cy + e.ry); break
      case 'POLYLINE': for (const p of e.points) expand(p.x, p.y); break
      case 'TEXT': expand(e.x, e.y); break
    }
  }
  if (!isFinite(minX)) return { minX: 0, minY: 0, maxX: 100, maxY: 100 }
  return { minX, minY, maxX, maxY }
}
