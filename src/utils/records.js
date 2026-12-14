import Papa from 'papaparse'
import { isTrigger } from '../data/catalog.js'
import { getLayers } from './workflow.js'

export const example = [
  ['Name','Email','Score','City','Interest'],
  ['Aditi Sharma','aditi@example.com',92,'Delhi','Design'],
  ['Rohan Das','rohan@example.com',43,'Mumbai','Engineering'],
  ['Diya Patel','diya@example.com',78,'Pune','Design'],
  ['Kabir Jain','kabir@example.com',66,'Delhi','Analytics'],
  ['Aarav Rao','aarav@example.com',85,'Bengaluru','Engineering'],
  ['Neha Sen','neha@example.com',58,'Kolkata','Design'],
  ['Isha Roy','isha@example.com',70,'Delhi','Analytics'],
  ['Ved Shah','ved@example.com',39,'Pune','Engineering'],
]

const blank = value => value == null || String(value).trim() === ''
const clean = value => value instanceof Date ? value.toISOString().slice(0,10) : String(value ?? '').trim()

export function table(matrix, name) {
  if (!matrix.length) throw Error('Provide a header row and at least one record.')
  const fields = Array.from(matrix[0], clean)
  if (!fields.length || fields.some(blank) || new Set(fields).size !== fields.length)
    throw Error('Column names must be unique and nonempty.')
  const rows = matrix.slice(1).filter(row => !row.every(blank)).map((row,i) => {
    if (row.length > fields.length) throw Error('Extra columns in record ' + (i+1))
    return Object.fromEntries(fields.map((key,j) => [key, typeof row[j]==='string'?row[j]:clean(row[j])]))
  })
  if (!rows.length) throw Error('Add at least one record.')
  if (rows.length > 10000 || fields.length > 100) throw Error('Use up to 10,000 rows and 100 columns.')
  return { fields, rows, name }
}

export function parseData(text, name, json) {
  if (!json) {
    const parsed = Papa.parse(text, { skipEmptyLines:'greedy' })
    if (parsed.errors.some(e => e.type !== 'Delimiter')) throw Error('Check the CSV quotes and separators.')
    return table(parsed.data, name)
  }
  const input = JSON.parse(text)
  const rows = Array.isArray(input) ? input : [input]
  if (!rows.length || rows.some(r => !r || typeof r !== 'object' || Array.isArray(r)))
    throw Error('Paste an object or an array of objects.')
  const fields = [...new Set(rows.flatMap(r => Object.keys(r)))]
  if (rows.length > 10000 || fields.length > 100) throw Error('Use up to 10,000 rows and 100 columns.')
  const matrix = rows.map(r => fields.map(k => {
    const v = Object.hasOwn(r,k) ? r[k] : ''
    if (Array.isArray(v)) return v.join(', ')
    if (v && typeof v === 'object') throw Error('Use flat JSON records without nested objects.')
    return v
  }))
  return table([fields, ...matrix], name)
}

export async function readData(file) {
  if (file.size > 5*1024*1024) throw Error('Choose a file under 5 MB.')
  if (/\.xlsx$/i.test(file.name)) {
    const { default: readExcel } = await import('read-excel-file')
    return table(await readExcel(file), file.name)
  }
  if (!/\.(csv|json)$/i.test(file.name)) throw Error('Use CSV, XLSX or JSON.')
  return parseData(await file.text(), file.name, /\.json$/i.test(file.name))
}

export const operators = ['≥','>','≤','<','=','≠','contains','starts with','is empty','is filled']
export const unary = op => ['is empty','is filled'].includes(op)
export const numeric = op => ['≥','>','≤','<'].includes(op)

export function number(value) {
  const text = clean(value).replace(/^[₹$€£]\s*/, "")
  if (!/^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(text)) return NaN
  return Number(text.replaceAll(',',''))
}

// Invalid numbers and absent cells stay in Review instead of becoming zero.
export function evaluate(row, { field, op, value }) {
  const raw = Object.hasOwn(row,field) ? row[field] : null
  if (unary(op)) return op === 'is empty' ? blank(raw) : !blank(raw)
  if (blank(raw)) return null
  if (numeric(op)) {
    const a = number(raw), b = number(value)
    if (!Number.isFinite(a) || !Number.isFinite(b)) return null
    return { '≥':a>=b, '>':a>b, '≤':a<=b, '<':a<b }[op]
  }
  const a = clean(raw).toLowerCase(), b = clean(value).toLowerCase()
  if (op === 'contains') return a.includes(b)
  if (op === 'starts with') return a.startsWith(b)
  return op === '=' ? a === b : a !== b
}

export function splitRows(rows, group) {
  const buckets = { matched:[], other:[], review:[] }
  for (const rule of group.rules) {
    if (!unary(rule.op) && blank(rule.value)) throw Error('Enter a value for ' + rule.field + '.')
    if (numeric(rule.op) && !Number.isFinite(number(rule.value))) throw Error('Enter a numeric threshold for ' + rule.field + '.')
  }
  for (const row of rows) {
    const tests = group.rules.map(r => evaluate(row,r))
    const match = group.mode === 'AND' ? !tests.includes(false) : tests.includes(true)
    const uncertain = tests.includes(null) && (group.mode === 'AND' ? match : !match)
    buckets[uncertain ? 'review' : match ? 'matched' : 'other'].push(row)
  }
  return buckets
}

export function defaultGroup(fields, node) {
  const score = fields.find(f => f.toLowerCase() === 'score')
  return { mode:'AND', rules:[{field:score || fields[0], op:score ? node.config.operator : 'is filled',
    value:score ? String(node.config.threshold) : ''}] }
}

export function conditions(flow) {
  const reachable = new Set()
  return getLayers(flow).flat().filter(n => {
    if (!isTrigger(n.kind) && !flow.edges.some(e => e.target === n.id && reachable.has(e.source))) return false
    reachable.add(n.id)
    return n.kind === 'condition'
  })
}

// Route complete records through the existing graph. Preserve identity on merges.
export function processRows(flow, data, groups) {
  // A transform creates a new object. Keep the input row ID so parallel
  // paths still merge once, with the first incoming edge taking priority.
  const identity = new WeakMap(data.rows.map((row,i)=>[row,i]))
  const outputs = new Map()
  const counts = []
  const splits = new Map()
  const score = data.fields.find(f => f.toLowerCase() === 'score')
  for (const node of getLayers(flow).flat()) {
    const edges = flow.edges.filter(e => e.target === node.id)
    const inputs = edges.flatMap(e => outputs.get(e.source)?.[e.sourceHandle] || [])
    if (!isTrigger(node.kind) && !edges.some(e => outputs.has(e.source))) continue
    const seen = new Set()
    const rows = isTrigger(node.kind) ? data.rows : inputs.filter(row => {
      const id = identity.get(row)
      if (seen.has(id)) return false
      seen.add(id)
      return true
    })
    counts.push({node, rows})
    if (node.kind === 'condition') {
      const split = splitRows(rows, groups[node.id])
      splits.set(node.id, split)
      outputs.set(node.id, {true:split.matched, false:split.other})
    } else if (node.kind === 'transform' && score) {
      const out = rows.map(row => {
        const n = number(row[score])
        if (!Number.isFinite(n)) return row
        const adjusted = {...row,[score]:String(Math.max(0,Math.min(100,n+node.config.amount)))}
        identity.set(adjusted,identity.get(row))
        return adjusted
      })
      outputs.set(node.id,{out})
    } else outputs.set(node.id,{out:rows})
  }
  return { counts, splits }
}

export function personalize(text,row) {
  return text.replace(/{{([^{}]+)}}/g,(token,key) => Object.hasOwn(row,key.trim()) ? row[key.trim()] : token)
}

export function csv(fields,rows) {
  return Papa.unparse({fields,data:rows.map(r => fields.map(f => r[f]))},
    {escapeFormulae:/^[\s]*[=+@\-\t\r]/})
}
