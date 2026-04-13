const fs = require('fs')
const path = require('path')

let handle = 100
const h = () => (handle++).toString(16).toUpperCase()

const header = () => `  0\nSECTION\n  2\nHEADER\n  9\n$ACADVER\n  1\nAC1015\n  9\n$INSUNITS\n 70\n4\n  0\nENDSEC\n`

const layerDef = (name, color) => `  0\nLAYER\n  5\n${h()}\n  2\n${name}\n 70\n0\n 62\n${color}\n  6\nCONTINUOUS\n`

const tables = (layers) => {
  const defs = layers.map(([n, c]) => layerDef(n, c)).join('')
  return `  0\nSECTION\n  2\nTABLES\n  0\nTABLE\n  2\nLAYER\n  5\n${h()}\n 70\n${layers.length}\n${defs}  0\nENDTAB\n  0\nENDSEC\n`
}

const line = (x1, y1, x2, y2, layer = '0') =>
  `  0\nLINE\n  5\n${h()}\n  8\n${layer}\n 10\n${x1}\n 20\n${y1}\n 30\n0.0\n 11\n${x2}\n 21\n${y2}\n 31\n0.0\n`

const circle = (cx, cy, r, layer = '0') =>
  `  0\nCIRCLE\n  5\n${h()}\n  8\n${layer}\n 10\n${cx}\n 20\n${cy}\n 30\n0.0\n 40\n${r}\n`

const arc = (cx, cy, r, sa, ea, layer = '0') =>
  `  0\nARC\n  5\n${h()}\n  8\n${layer}\n 10\n${cx}\n 20\n${cy}\n 30\n0.0\n 40\n${r}\n 50\n${sa}\n 51\n${ea}\n`

const text = (x, y, str, height = 2.5, layer = '0') =>
  `  0\nTEXT\n  5\n${h()}\n  8\n${layer}\n 10\n${x}\n 20\n${y}\n 30\n0.0\n 40\n${height}\n  1\n${str}\n`

const polyline = (points, layer = '0', closed = false) => {
  const pts = points.map(([x, y]) => `  0\nVERTEX\n  5\n${h()}\n  8\n${layer}\n 10\n${x}\n 20\n${y}\n 30\n0.0\n`).join('')
  return `  0\nPOLYLINE\n  5\n${h()}\n  8\n${layer}\n 66\n1\n 70\n${closed ? 1 : 0}\n${pts}  0\nSEQEND\n  5\n${h()}\n`
}

const blockDef = (name, entities) =>
  `  0\nBLOCK\n  5\n${h()}\n  2\n${name}\n 70\n0\n 10\n0.0\n 20\n0.0\n 30\n0.0\n  3\n${name}\n${entities}  0\nENDBLK\n  5\n${h()}\n`

const attdef = (tag, prompt, def, x, y, height = 2) =>
  `  0\nATTDEF\n  5\n${h()}\n  8\n0\n 10\n${x}\n 20\n${y}\n 30\n0.0\n 40\n${height}\n  1\n${def}\n  3\n${prompt}\n  2\n${tag}\n 70\n0\n`

const insert = (blockName, x, y, layer = '0', attributes = {}) => {
  const attrEntries = Object.entries(attributes).map(([tag, val]) =>
    `  0\nATTRIB\n  5\n${h()}\n  8\n${layer}\n 10\n${x}\n 20\n${y}\n 30\n0.0\n 40\n2.0\n  1\n${val}\n  2\n${tag}\n 70\n0\n`
  ).join('')
  const hasAttribs = attrEntries.length > 0
  return `  0\nINSERT\n  5\n${h()}\n  8\n${layer}\n  2\n${blockName}\n 10\n${x}\n 20\n${y}\n 30\n0.0\n 41\n1.0\n 42\n1.0\n 43\n1.0\n 50\n0.0\n${hasAttribs ? ` 66\n1\n` : ''}${attrEntries}${hasAttribs ? `  0\nSEQEND\n  5\n${h()}\n` : ''}`
}

const layers = [
  ['OUTLINE', 7], ['DIMENSIONS', 3], ['CENTERLINES', 1],
  ['HIDDEN', 8], ['ANNOTATIONS', 2], ['HARDWARE', 4], ['TITLEBLOCK', 5],
]

const boltBlock = blockDef('M6_BOLT',
  circle(0, 0, 3, '0') + line(0, 3, 0, -12, '0') +
  attdef('PARTNO', 'Part Number', 'M6x20-SS', 5, 2) +
  attdef('DESC', 'Description', 'Hex bolt M6x20 stainless', 5, 0) +
  attdef('MATERIAL', 'Material', 'SS304', 5, -2)
)

const washerBlock = blockDef('WASHER_M6',
  circle(0, 0, 6.5, '0') + circle(0, 0, 3.2, '0') +
  attdef('PARTNO', 'Part Number', 'WS-M6-STD', 5, 2) +
  attdef('DESC', 'Description', 'Flat washer M6', 5, 0) +
  attdef('MATERIAL', 'Material', 'SS304', 5, -2)
)

const nutBlock = blockDef('NUT_M6',
  polyline([[5.2,0],[2.6,4.5],[-2.6,4.5],[-5.2,0],[-2.6,-4.5],[2.6,-4.5]], '0', true) +
  circle(0, 0, 3, '0') +
  attdef('PARTNO', 'Part Number', 'NUT-M6-HEX', 5, 2) +
  attdef('DESC', 'Description', 'Hex nut M6', 5, 0) +
  attdef('MATERIAL', 'Material', 'SS304', 5, -2)
)

const blocks = `  0\nSECTION\n  2\nBLOCKS\n${boltBlock}${washerBlock}${nutBlock}  0\nENDSEC\n`

const entities = []

// Plate outline
entities.push(line(0,0,200,0,'OUTLINE'), line(200,0,200,120,'OUTLINE'), line(200,120,0,120,'OUTLINE'), line(0,120,0,0,'OUTLINE'))
// Corner fillets
entities.push(arc(10,10,10,180,270,'OUTLINE'), arc(190,10,10,270,360,'OUTLINE'), arc(190,110,10,0,90,'OUTLINE'), arc(10,110,10,90,180,'OUTLINE'))
// Center hole
entities.push(circle(100,60,20,'OUTLINE'))
// Centerlines
entities.push(line(70,60,130,60,'CENTERLINES'), line(100,30,100,90,'CENTERLINES'))
// Bolt holes
const boltHoles = [[30,30],[170,30],[170,90],[30,90]]
for (const [bx,by] of boltHoles) {
  entities.push(circle(bx,by,3.5,'OUTLINE'), line(bx-8,by,bx+8,by,'CENTERLINES'), line(bx,by-8,bx,by+8,'CENTERLINES'))
}
// Hidden slot
entities.push(line(80,45,120,45,'HIDDEN'), line(120,45,120,75,'HIDDEN'), line(120,75,80,75,'HIDDEN'), line(80,75,80,45,'HIDDEN'))
// Dimensions
entities.push(line(0,-15,200,-15,'DIMENSIONS'), line(0,-10,0,-20,'DIMENSIONS'), line(200,-10,200,-20,'DIMENSIONS'), text(95,-20,'200',3,'DIMENSIONS'))
entities.push(line(215,0,215,120,'DIMENSIONS'), line(210,0,220,0,'DIMENSIONS'), line(210,120,220,120,'DIMENSIONS'), text(220,57,'120',3,'DIMENSIONS'))
entities.push(text(122,60,'Ø40',3,'DIMENSIONS'))
// Title block
entities.push(line(0,-60,200,-60,'TITLEBLOCK'), line(0,-35,200,-35,'TITLEBLOCK'), line(100,-60,100,-35,'TITLEBLOCK'))
entities.push(text(5,-50,'DXF Viewer Sample Drawing',4,'TITLEBLOCK'), text(5,-42,'Base Plate Assembly',3,'TITLEBLOCK'))
entities.push(text(105,-50,'Rev: A',3,'TITLEBLOCK'), text(105,-42,'Scale: 1:1',3,'TITLEBLOCK'))
// Block inserts (BOM source)
for (const [bx,by] of boltHoles) {
  entities.push(insert('M6_BOLT', bx, by, 'HARDWARE', { PARTNO:'M6x20-SS', DESC:'Hex bolt M6x20 stainless', MATERIAL:'SS304' }))
  entities.push(insert('WASHER_M6', bx, by+0.5, 'HARDWARE', { PARTNO:'WS-M6-STD', DESC:'Flat washer M6', MATERIAL:'SS304' }))
  entities.push(insert('NUT_M6', bx, by-0.5, 'HARDWARE', { PARTNO:'NUT-M6-HEX', DESC:'Hex nut M6', MATERIAL:'SS304' }))
}
// Annotations
entities.push(text(5,125,'ALL DIMENSIONS IN MM',2.5,'ANNOTATIONS'), text(5,130,'MATERIAL: AL6061-T6',2.5,'ANNOTATIONS'), text(5,135,'FINISH: ANODIZED',2.5,'ANNOTATIONS'))

const entitiesSection = `  0\nSECTION\n  2\nENTITIES\n${entities.join('')}  0\nENDSEC\n`
const dxf = [header(), tables(layers), blocks, entitiesSection, `  0\nEOF\n`].join('')

const outDir = path.join(__dirname, '..', 'public')
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true })
const outPath = path.join(outDir, 'sample.dxf')
fs.writeFileSync(outPath, dxf, 'utf8')
console.log(`✓ Written: ${outPath}`)
console.log(`  Layers: ${layers.length}, Entities: ${entities.length}, Blocks: 3`)
