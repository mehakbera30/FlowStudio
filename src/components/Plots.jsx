import {useRef} from 'react'
import {Download} from 'lucide-react'
import {fmt} from '../utils/analytics'

const palette=['#b6f577','#7fc2ff','#c2a0ff','#ffb879','#56dbcd','#f899bb','#f4df7e','#8697ff','#a8d5e5','#caa695','#a1b389','#d18ee4']
const color=i=>palette[i%palette.length]
const short=s=>s.length>12?s.slice(0,10)+'…':s
function hit(fn,label) {
  return {tabIndex:0,role:'button','aria-label':label,onClick:fn,onKeyDown:e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();fn()}
  }}
}

function Wheel({points,donut,pick}) {
  const total=points.reduce((s,p)=>s+p.value,0)
  let start=-Math.PI/2
  return <>
    {points.map((p,i)=>{
      if(!p.value) return null
      const end=start+2*Math.PI*p.value/total
      const xy=a=>[190+128*Math.cos(a),162+128*Math.sin(a)].join(' ')
      const d='M190 162 L'+xy(start)+' A128 128 0 '+(end-start>Math.PI?1:0)+' 1 '+xy(end)+' Z'
      start=end
      const title=p.label+' · '+fmt(p.value)+' ('+fmt(100*p.value/total)+'%)'
      return <g key={i} {...hit(()=>pick(p),title)} fill={color(i)}><title>{title}</title>
        {p.value===total?<circle cx="190" cy="162" r="128"/>:<path d={d} stroke="#16181e" strokeWidth="2"/>}</g>
    })}
    {donut && <g pointerEvents="none"><circle cx="190" cy="162" r="78" fill="#16181e"/>
      <text x="190" y="157" textAnchor="middle">Total</text>
      <text x="190" y="184" textAnchor="middle" fontSize="21">{fmt(total)}</text></g>}
    {points.map((p,i)=><g key={i} {...hit(()=>pick(p),p.label)} transform={'translate(385 '+(163+(i-(points.length-1)/2)*24)+')'}>
      <circle r="5" fill={color(i)}/><text x="14" y="5">{short(p.label)}</text>
      <text x="260" y="5" textAnchor="end">{(100*p.value/total).toFixed(1)}%</text>
    </g>)}
  </>
}

function Axes({points,chart,pick,fit}) {
  const scatter=!!fit, n=points.length, line=chart==='Line'||chart==='Area'
  const xs=scatter?points.map(p=>p.x):[]
  const xmin=scatter?Math.min(...fit.points.map(p=>p.x)):0, xmax=scatter?Math.max(...fit.points.map(p=>p.x)):0
  const ys=points.map(p=>scatter?p.y:p.value)
  const limits=scatter?fit.points.map(p=>p.y):ys
  if(scatter && fit.slope!==null) limits.push(fit.slope*xmin+fit.intercept,fit.slope*xmax+fit.intercept)
  const low=Math.min(0,...limits), high=Math.max(0,...limits)|| (low===0?1:0)
  const y=v=>269-232*(v-low)/(high-low)
  const x=v=>90+550*(scatter?(xmax===xmin ? .5:(v-xmin)/(xmax-xmin)):(v+.5)/n)
  const coords=ys.map((v,i)=>x(i)+','+y(v)).join(' ')
  const width=Math.min(65,420/n)
  return <>
    {[0,1,2,3,4].map(i=>{
      const v=low+(high-low)*i/4
      return <g key={i}><path d={'M86 '+y(v)+' h562'} stroke="#343944"/>
        <text x="79" y={y(v)+5} textAnchor="end">{Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:2}).format(v)}</text></g>
    })}
    {chart==='Area' && <polygon points={x(0)+','+y(0)+' '+coords+' '+x(n-1)+','+y(0)} fill="#a2ed72" opacity=".13"/>}
    {line && <polyline points={coords} stroke="#b6f577" fill="none" strokeWidth="3"/>}
    {scatter && fit.slope!==null && <line x1={x(xmin)} x2={x(xmax)} y1={Math.max(24,Math.min(276,y(fit.slope*xmin+fit.intercept)))} y2={Math.max(24,Math.min(276,y(fit.slope*xmax+fit.intercept)))} stroke="#ffc182" strokeWidth="2"/>}
    {scatter && [xmin,xmax].map((v,i)=><text x={x(v)} y="298" key={i} textAnchor="middle">{fmt(v)}</text>)}
    {points.map((p,i)=>{
      const cx=x(scatter?p.x:i), cy=y(ys[i])
      const title=scatter?fmt(p.x)+' → '+fmt(p.y):p.label+' · '+fmt(p.value)
      return <g key={i} {...hit(()=>pick(scatter?{label:title,records:[p.row]}:p),title)}>
        <title>{title}</title>
        {line||scatter?<circle cx={cx} cy={cy} r={scatter?4:5} fill={scatter?'#75c8ff':'#b6f577'} opacity={scatter ? .73:1}/>:
          <rect x={cx-width/2} width={width} y={Math.min(cy,y(0))} height={Math.max(1,Math.abs(y(0)-cy))} rx="4" fill={chart==='Histogram'?'#bca0ff':color(i)}/>}
        {!scatter && i%Math.ceil(n/7)===0 && <text x={cx} y="298" textAnchor="middle" fontSize="13">{short(p.label).slice(0,9)}</text>}
      </g>
    })}
  </>
}

export default function Plot({points,chart,pick,title,fit}) {
  const svg=useRef(null)
  function save() {
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg.current)],{type:'image/svg+xml'}))
    a.download='flowstudio-'+chart+'.svg'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),1500)
  }
  const wheel=['Pie','Donut'].includes(chart)
  if(!points.length) return <p>No valid values to plot. Try Count or another column.</p>
  if(wheel && (points.some(p=>p.value<0)||points.every(p=>!p.value))) return <p>Pie and donut charts require nonnegative values with a positive total. Try Bar.</p>
  return <div className="plot">
    <div className="data-line"><b>{title}</b><button className="button" onClick={save}><Download size={15}/> SVG</button></div>
    <svg ref={svg} viewBox="0 0 690 330" aria-label={title} fontFamily="Arial, sans-serif" fill="#d7dbe7" fontSize="15">
      <rect width="690" height="330" fill="#16181e"/>
      <text x="20" y="20" fontSize="14">{title.slice(0,85)}</text>
      {wheel?<Wheel points={points} donut={chart==='Donut'} pick={pick}/>:<Axes {...{points,chart,pick,fit}}/>}
    </svg>
  </div>
}
