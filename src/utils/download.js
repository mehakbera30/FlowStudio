import {csv} from './records.js'

export async function downloadRows(rows, fields, config) {
  const columns=config.columns || fields
  if (!columns.length || columns.some(f=>!fields.includes(f))) throw Error('Choose available columns.')
  const name=config.filename.trim().replace(/[^\w.-]+/g,'-')+'.'+config.format.toLowerCase()
  const selected=rows.map(r=>Object.fromEntries(columns.map(f=>[f,Object.hasOwn(r,f)?r[f]:null])))
  if (config.format==='XLSX') {
    const {default:write}=await import('write-excel-file/browser')
    const header=columns.map(value=>({value,type:String,fontWeight:'bold'}))
    const body=selected.map(r=>columns.map(f=>r[f]==null?null:{value:r[f],type:typeof r[f]==='number'?Number:String}))
    return write([header, ...body], {
  columns: columns.map(() => ({ width: 22 }))
}).toFile(name)
  }
  const json=config.format==='JSON'
  const content=json?JSON.stringify(selected,null,2):'\ufeff'+csv(columns,selected)
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([content],{type:json?'application/json':'text/csv;charset=utf-8'}))
  a.download=name
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
