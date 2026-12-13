import {catalog, operations} from './catalog.js'

// Library shortcuts create regular Calculate nodes so saved workflows stay compatible.
const shortcuts = [
  ['Σ', 'total add'],
  ['#', 'rows tally'],
  ['x̄', 'avg mean'],
  ['↑', 'max largest highest'],
  ['↓', 'min smallest lowest'],
  ['ƒ', 'all five statistics summary'],
]

export const library = Object.entries(catalog).map(([key,item]) => ({
  key, kind:key, name:item.name, group:item.group,
  aliases:key==='analytics'?'bar graph pie donut line area histogram pivot dashboard regression correlation scatter trends outliers charts statistics':'' ,
}))

operations.forEach((operation,i) => {
  const [symbol,aliases] = shortcuts[i]
  const name = operation === 'All five' ? 'Calculate All' : operation
  library.push({key:'math-'+i, kind:'calculate', group:'Mathematics', name,
    symbol, aliases, config:{operation,label:name}})
})

export function searchNodes(query) {
  const words = query.trim().toLowerCase().split(/\s+/)
  return library.filter(({name,group,aliases=''}) => {
    const terms = (name+' '+group+' '+aliases+' '+(group==='Mathematics'?'maths':'')).toLowerCase()
    return words.every(word => terms.includes(word))
  })
}
