'use client'

import { useState, useMemo } from 'react'

function downloadCSV(bom) {
  if (!bom.length) return
  const attrKeys = [...new Set(bom.flatMap(r => Object.keys(r.attributes ?? {})))]
  const headers = ['Block Name', 'Count', ...attrKeys]
  const rows = bom.map(row => [row.blockName, row.count, ...attrKeys.map(k => row.attributes?.[k] ?? '')])
  const csv = [headers, ...rows].map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = 'bom.csv'; a.click()
  URL.revokeObjectURL(url)
}

export default function BomTable({ bom }) {
  const [search, setSearch] = useState('')
  const [sortKey, setSortKey] = useState('count')
  const [sortDir, setSortDir] = useState('desc')

  const attrKeys = useMemo(() => [...new Set(bom.flatMap(r => Object.keys(r.attributes ?? {})))], [bom])

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return bom
      .filter(row => !q || row.blockName.toLowerCase().includes(q) ||
        Object.values(row.attributes ?? {}).some(v => String(v).toLowerCase().includes(q)))
      .sort((a, b) => {
        const av = sortKey === 'count' ? a.count : (a.attributes?.[sortKey] ?? '')
        const bv = sortKey === 'count' ? b.count : (b.attributes?.[sortKey] ?? '')
        if (typeof av === 'number') return sortDir === 'asc' ? av - bv : bv - av
        return sortDir === 'asc' ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av))
      })
  }, [bom, search, sortKey, sortDir])

  const toggleSort = (key) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir('desc') }
  }

  const SortIcon = ({ col }) => (
    <span className={`ml-1 text-xs ${sortKey === col ? 'text-accent' : 'text-muted'}`}>
      {sortKey === col ? (sortDir === 'asc' ? '↑' : '↓') : '↕'}
    </span>
  )

  if (!bom.length) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 text-center px-6">
        <div className="w-12 h-12 rounded-xl bg-panel border border-border flex items-center justify-center">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#4a4a5a" strokeWidth="1.5">
            <rect x="2" y="3" width="16" height="14" rx="2"/><path d="M6 7h8M6 10h8M6 13h4"/>
          </svg>
        </div>
        <p className="text-text-dim text-sm">No block references found</p>
        <p className="text-muted text-xs">BOM requires INSERT entities with named blocks in your DXF</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 p-4 border-b border-border shrink-0">
        <div className="flex-1 relative">
          <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="5.5" cy="5.5" r="4"/><path d="M9 9l2.5 2.5"/>
          </svg>
          <input type="text" placeholder="Search blocks…" value={search} onChange={e => setSearch(e.target.value)}
            className="w-full bg-surface border border-border rounded-lg pl-8 pr-3 py-1.5 text-sm text-text placeholder-muted font-mono focus:outline-none focus:border-accent transition-colors" />
        </div>
        <div className="text-text-dim font-mono text-xs shrink-0">{filtered.length} / {bom.length} blocks</div>
        <button onClick={() => downloadCSV(bom)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-accent/10 border border-accent/30 hover:bg-accent/20 rounded-lg text-accent text-sm font-medium transition-colors shrink-0">
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M6.5 1v8M3.5 6l3 3 3-3" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M1 10v2h11v-2"/>
          </svg>
          CSV
        </button>
      </div>
      <div className="flex-1 overflow-auto">
        <table className="w-full text-sm border-collapse">
          <thead className="sticky top-0 bg-surface z-10">
            <tr>
              <th className="text-left px-4 py-2.5 text-text-dim font-medium cursor-pointer hover:text-text border-b border-border whitespace-nowrap select-none" onClick={() => toggleSort('blockName')}>
                Block <SortIcon col="blockName" />
              </th>
              <th className="text-right px-4 py-2.5 text-text-dim font-medium cursor-pointer hover:text-text border-b border-border whitespace-nowrap select-none" onClick={() => toggleSort('count')}>
                Qty <SortIcon col="count" />
              </th>
              {attrKeys.map(k => (
                <th key={k} className="text-left px-4 py-2.5 text-text-dim font-medium cursor-pointer hover:text-text border-b border-border whitespace-nowrap select-none" onClick={() => toggleSort(k)}>
                  {k} <SortIcon col={k} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((row, i) => (
              <tr key={row.blockName} className={`border-b border-border/50 hover:bg-panel/50 transition-colors ${i % 2 === 0 ? '' : 'bg-surface/30'}`}>
                <td className="px-4 py-2.5 font-mono text-xs text-accent">{row.blockName}</td>
                <td className="px-4 py-2.5 text-right font-mono text-text">{row.count}</td>
                {attrKeys.map(k => (
                  <td key={k} className="px-4 py-2.5 text-text-dim text-xs">{row.attributes?.[k] ?? <span className="text-muted">—</span>}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
