import fs from 'node:fs'
import path from 'node:path'

const w1252Extra = new Map([
  [0x20ac, 0x80], [0x201a, 0x82], [0x0192, 0x83], [0x201e, 0x84], [0x2026, 0x85],
  [0x2020, 0x86], [0x2021, 0x87], [0x02c6, 0x88], [0x2030, 0x89], [0x0160, 0x8a],
  [0x2039, 0x8b], [0x0152, 0x8c], [0x017d, 0x8e], [0x2018, 0x91], [0x2019, 0x92],
  [0x201c, 0x93], [0x201d, 0x94], [0x2022, 0x95], [0x2013, 0x96], [0x2014, 0x97],
  [0x02dc, 0x98], [0x2122, 0x99], [0x0161, 0x9a], [0x203a, 0x9b], [0x0153, 0x9c],
  [0x017e, 0x9e], [0x0178, 0x9f],
])

const decoder = new TextDecoder('utf-8', { fatal: true })

function repairString(str) {
  const bytes = []
  for (const ch of str) {
    const cp = ch.codePointAt(0)
    if (cp <= 0xff) {
      bytes.push(cp)
    } else if (w1252Extra.has(cp)) {
      bytes.push(w1252Extra.get(cp))
    } else {
      return str
    }
  }
  try {
    return decoder.decode(new Uint8Array(bytes))
  } catch {
    return str
  }
}

function repairJson(val) {
  if (typeof val === 'string') return repairString(val)
  if (Array.isArray(val)) return val.map(repairJson)
  if (val && typeof val === 'object') {
    const out = {}
    for (const [k, v] of Object.entries(val)) out[k] = repairJson(v)
    return out
  }
  return val
}

for (const file of fs.readdirSync('public/locales').filter(f => f.endsWith('.json'))) {
  const p = path.join('public/locales', file)
  const repaired = repairJson(JSON.parse(fs.readFileSync(p, 'utf8')))
  fs.writeFileSync(p, JSON.stringify(repaired, null, 2) + '\n', 'utf8')
}

for (const htmlFile of ['index.html', 'privacy/index.html']) {
  if (!fs.existsSync(htmlFile)) continue
  const fixed = fs.readFileSync(htmlFile, 'utf8').replace(/[^\u0020-\u007E\r\n\t]+/g, repairString)
  fs.writeFileSync(htmlFile, fixed, 'utf8')
}
