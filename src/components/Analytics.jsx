import {useMemo,useState} from 'react'
import {charts,metrics,describe,measure,groupRows,histogram,pivot,regression,fmt} from '../utils/analytics'
import {number} from '../utils/records'
import {downloadRows} from '../utils/download'
import {Results} from './DataStudio'
import Plot from './Plots'
import './analytics.css'

function Cards({items}) {
  return <div className="kpis">{Object.entries(items).map(([key,n])=>
    <div key={key}>{key}<strong>{fmt(n)}</strong></div>)}</div>
}

function Export({matrix}) {
  return <button className="button" onClick={()=>{
    const [header,...body]=matrix
    const keys=header.map((_,i)=>String(i))
    // Prefix only repeated headings to avoid losing a group named Total.
    const fields=keys.map((i)=>header.indexOf(header[i])===Number(i)?header[i]:header[i]+' ('+i+')')
    downloadRows(body.map(row=>Object.fromEntries(fields.map((f,i)=>[f,row[i]]))),fields,{format:'CSV',filename:'analysis'})
  }}>Export table</button>
}

function CrossTable({rows,by,across,value,metric,period,pick}) {
  const {cols,grid}=pivot(rows,by,across,value,metric,period)
  if(cols.length>40||grid.length>500) return <p>Choose a smaller grouping for this pivot (up to 500 rows and 40 columns).</p>
  const matrix=[[by+' / '+across,...cols.map(c=>c.label),'Total'],
    ...grid.map(g=>[g.label,...cols.map(c=>measure(g.cells.get(c.label)||[],value,metric)),g.total]),
    ['Total',...cols.map(c=>measure(c.records,value,metric)),measure(rows,value,metric)]]
  return <>
    <div className="data-line"><b>{metric} · {value} by {by} and {across}</b><Export matrix={matrix}/></div>
    <div className="grid-scroll"><table><thead><tr>{matrix[0].map((v,i)=><th key={i}>{v}</th>)}</tr></thead>
      <tbody>{matrix.slice(1).map(([label,...values],i)=><tr key={i}><th>{label}</th>{values.map((v,j)=>{
        const records=grid[i]?(cols[j]?grid[i].cells.get(cols[j].label):grid[i].records):(cols[j]?.records||rows)
        return <td key={j}><button className="trace" disabled={!records?.length} onClick={()=>pick({label:label+' · '+(cols[j]?.label||'Total'),records})}>{fmt(v)}</button></td>
      })}</tr>)}</tbody></table></div>
    <p>Click a value to inspect its records. Totals are recomputed from the underlying rows.</p>
  </>
}

function Relationships({rows,numeric,value,predictor,pick,set}) {
  const fit=regression(rows,predictor,value)
  const keys=[...new Set([predictor,value,...numeric])].slice(0,8)
  const matrix=useMemo(()=>keys.map(a=>keys.map(b=>regression(rows,a,b).r)),[rows,JSON.stringify(keys)])
  return <>
    <Cards items={{'Paired rows':fit.n,'Pearson r':fit.r,'R²':fit.r2,Slope:fit.slope,Intercept:fit.intercept}}/>
    <Plot chart="Scatter" title={predictor+' (X) vs '+value+' (Y)'} points={fit.points.slice(0,1000)} fit={fit} pick={pick}/>
    <p>{fit.n>1000?'Showing the first 1,000 points. ':''}The fitted line uses all complete pairs. {fit.slope===null?'Choose a varying numeric X column.': 'Estimated Y = '+fmt(fit.slope)+' × X + ('+fmt(fit.intercept)+').'} Correlation does not establish causation.</p>
    <div className="data-line"><b>Correlation matrix · up to 8 fields</b><Export matrix={[['Field',...keys],...matrix.map((r,i)=>[keys[i],...r])]}/></div>
    <div className="grid-scroll"><table><thead><tr><th>Y / X</th>{keys.map(k=><th key={k}>{k}</th>)}</tr></thead>
      <tbody>{matrix.map((r,i)=><tr key={i}><th>{keys[i]}</th>{r.map((v,j)=>
        <td key={j} style={{background:v===null?'':(v<0?'rgba(241,133,91,':'rgba(57,202,176,')+Math.abs(v)*.48+')'}}>
          <button onClick={()=>set({predictor:keys[j],value:keys[i]})}>{fmt(v)}</button></td>)}</tr>)}</tbody></table></div>
    <p>Click a cell to compare its fields. Teal is positive, orange is negative. A dash means insufficient variation or data.</p>
  </>
}

export default function Analytics({step,config,set,history}) {
  const {input:rows,fields}=step
  const [view,tab]=useState('Explore')
  const [selected,select]=useState(null)
  const [bins,bin]=useState(8)
  const numeric=useMemo(()=>fields.filter(k=>rows.some(r=>Number.isFinite(number(r[k])))),[fields,rows])
  const categories=fields.filter(f=>!numeric.includes(f))
  const auto={by:categories.find(f=>/city|region|status|category/i.test(f))||categories[0]||fields[0],
    value:numeric.find(f=>/amount|sales|revenue/i.test(f))||numeric[0]||fields[0]}
  const resolve=k=>config[k]==='Auto'?auto[k]:config[k]
  const value=resolve('value'),by=resolve('by')
  auto.across=categories.find(f=>f!==by)||fields.at(-1)
  auto.predictor=numeric.find(f=>f!==value)||value
  const across=resolve('across'),predictor=resolve('predictor')
  const {chart,metric,period,sort}=config
  const hist=chart==='Histogram'
  const stats=useMemo(()=>describe(rows,value),[rows,value])
  function update(patch){select(null);set(patch)}
  function field(key,label,options) {
    return <label>{label}<select value={config[key]} onChange={e=>{
      const next=e.target.value
      update({[key]:next,...(key==='by'?{period:'Exact'}:{}),
        ...(key==='chart'&&['Line','Area'].includes(next)?{sort:'Label'}:{})})
    }}>
      {!options&&<option value="Auto">Auto ({auto[key]})</option>}
      {!options&&config[key]!=='Auto'&&!fields.includes(config[key])&&<option value={config[key]}>Missing · {config[key]}</option>}
      {(options||fields).map(f=><option key={f}>{f}</option>)}
    </select></label>
  }
  const grouped=view==='Pivot'||(view==='Explore'&&!hist)
  const points=useMemo(()=>{
    if(view!=='Explore') return []
    if(hist) return histogram(rows,value,bins)
    const groups=groupRows(rows,by,period).map(g=>({...g,value:measure(g.records,value,metric)})).filter(g=>Number.isFinite(g.value))
    if(sort==='Label') groups.sort((a,b)=>a.label.localeCompare(b.label,undefined,{numeric:true}))
    if(sort==='Highest'||sort==='Lowest') groups.sort((a,b)=>(a.value-b.value)*(sort==='Highest'?-1:1))
    return groups
  },[rows,view,hist,value,bins,by,period,metric,sort])
  const wheel=['Pie','Donut'].includes(chart)
  const shown=points.slice(0,wheel?12:chart==='Bar'?30:120)
  const title=hist?'Distribution of '+value:(metric==='Count'?'Records':metric+' of '+value)+' by '+by
  const missing=[by,across,value,predictor].filter(k=>!fields.includes(k))
  const pick=p=>{select(p);requestAnimationFrame(()=>document.querySelector('.drill')?.scrollIntoView({block:'nearest'}))}
  return <section className="analysis">
    <div className="views">{['Explore','Pivot','Relationships','Data quality'].map(v=>
      <button key={v} aria-pressed={view===v} onClick={()=>{select(null);tab(v)}}>{v}</button>)}</div>
    <div className="parameters">
      {view==='Explore'&&field('chart','Chart',charts)}
      {grouped&&field('by','Group by')}
      {view==='Pivot'&&field('across','Columns')}
      {grouped&&field('metric','Aggregate',metrics)}
      {view==='Relationships'&&field('predictor','X · predictor')}
      {field('value',view==='Relationships'?'Y · response':'Measure')}
      {grouped&&field('period','Date grouping',['Exact','Day','Month','Year'])}
      {grouped&&view==='Explore'&&field('sort','Sort',['Highest','Lowest','Label','Input'])}
      {hist&&view==='Explore'&&<label>Bins<select value={bins} onChange={e=>{select(null);bin(+e.target.value)}}>{[5,8,10,15,20].map(v=><option key={v}>{v}</option>)}</select></label>}
    </div>
    {!!missing.length&&<p className="danger">Missing fields · {missing.join(', ')} <button className="trace" onClick={()=>update({by:'Auto',across:'Auto',value:'Auto',predictor:'Auto',period:'Exact'})}>Reset fields</button></p>}
    {!rows.length?<p>No rows reached this branch. Check your filter.</p>:<>
      {view!=='Relationships'&&<Cards items={{Records:rows.length,['Sum · '+value]:stats.sum,Average:stats.avg,Median:stats.median,'Outliers':stats.outliers.length}}/>}
      {view==='Explore'&&<>
        {points.length>shown.length&&<p>Showing {shown.length} of {points.length} groups. Percentages cover displayed groups only. The export includes every group.</p>}
        <div className="explore-grid">
          <Plot {...{chart,pick,title}} points={shown}/>
          <div><div className="data-line"><b>{hist?'Bins':'Groups'}</b><Export matrix={[[hist?'Range':by,hist?'Count':metric],...points.map(p=>[p.label,p.value])]}/></div>
          <div className="group-list">{shown.map((p,i)=><button key={i} onClick={()=>pick(p)}><span>{p.label}</span><b>{fmt(p.value)}</b></button>)}</div></div>
        </div>
        <p>Click a mark or group to see its records. {hist?'Bins include their lower bound. The last includes the maximum.':'Use Date grouping with YYYY-MM-DD dates. Count includes all records. Numeric aggregates skip nonnumeric cells.'}</p>
      </>}
      {view==='Pivot'&&<CrossTable {...{rows,by,across,value,metric,period,pick}}/>}
      {view==='Relationships'&&<Relationships {...{rows,numeric,value,predictor,pick}} set={update}/>}
      {view==='Data quality'&&<>
        <Cards items={{Numeric:stats.n,Minimum:stats.min,'Q1':stats.q1,'Q3':stats.q3,Maximum:stats.max,'90th percentile':stats.p90,'Sample SD':stats.sd}}/>
        <div className="data-line"><b>{value} · 1.5 × IQR rule</b><button className="button" disabled={!stats.outliers.length} onClick={()=>pick({label:'Outliers',records:stats.outliers})}>Inspect outliers</button></div>
        <p>Outliers fall below Q1 − 1.5 × IQR or above Q3 + 1.5 × IQR. IQR is Q3 minus Q1.</p>
        <div className="grid-scroll"><table><thead><tr><th>Column</th><th>Distinct</th><th>Numeric</th><th>Missing</th><th>Complete</th></tr></thead>
          <tbody>{fields.map(f=>{
            const blank=rows.filter(r=>String(r[f]??'').trim()==='')
            return <tr key={f}><th>{f}</th><td>{measure(rows,f,'Distinct')}</td><td>{rows.filter(r=>Number.isFinite(number(r[f]))).length}</td>
            <td><button disabled={!blank.length} className="trace" onClick={()=>pick({label:'Missing '+f,records:blank})}>{blank.length}</button></td><td>{fmt(100*(1-blank.length/rows.length))}%</td></tr>
          })}</tbody></table></div>
      </>}
      {selected&&<div className="drill"><button className="trace" onClick={()=>select(null)}>Clear selection</button>
        <Results key={selected.label} fields={fields} history={history} rows={selected.records} label={selected.label}/></div>}
    </>}
    <p>This view passes incoming rows through unchanged. Use Export table for summaries and Records for source data.</p>
  </section>
}
