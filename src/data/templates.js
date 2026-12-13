import { makeNode } from './catalog.js'

function template(name, steps, links) {
  const nodes = steps.map(([kind, x, y, config], index) =>
    makeNode(kind, { x, y }, config, 'n' + index)
  )
  const edges = links.map(([from, to, sourceHandle = 'out'], index) => ({
    id: 'e' + index, source: nodes[from].id, target: nodes[to].id, sourceHandle,
  }))
  return { name, nodes, edges }
}

export const templates = [
  {
    description: 'Route high-scoring leads to sales and follow up with everyone else.',
    flow: template('Lead Qualification', [
      ['webhook', 0, 0],
      ['condition', 288, 0],
      ['slack', 620, -168],
      ['email', 620, 168],
      ['sheets', 932, 0],
    ], [[0, 1], [1, 2, 'true'], [1, 3, 'false'], [2, 4], [3, 4]]),
  },
  {
    description: 'Welcome each signup, wait a day, then send a getting-started email.',
    flow: template('New User Onboarding', [
      ['webhook', 0, 0, { event: 'User signed up', path: '/signups' }],
      ['email', 300, 0, { subject: 'Welcome aboard!', message: 'Your workspace is ready. Let’s build your first flow.' }],
      ['delay', 600, 0, { duration: 1, unit: 'days' }],
      ['email', 900, 0, { subject: 'Getting started', message: 'Try a workflow template to explore your workspace.' }],
    ], [[0, 1], [1, 2], [2, 3]]),
  },
  {
    description: 'Fetch a sample report each morning, log the result and notify the team.',
    flow: template('Daily Report', [
      ['schedule', 0, 0],
      ['http', 305, 0, { url: 'https://example.com/report' }],
      ['sheets', 620, -168, { sheet: 'Reports' }],
      ['slack', 620, 168, { channel: '#updates', message: 'The daily report is ready.' }],
    ], [[0, 1], [1, 2], [1, 3]]),
  },
]

export const ordersTemplate = {
  description:'Filter paid orders, calculate revenue and export the result. Inspect unpaid orders separately.',
  flow: template('Order Analytics', [
    ['input',0,0],
    ['condition',305,0,{label:'Paid orders',group:{mode:'AND',rules:[{field:'Status',op:'=',value:'Paid'}]}}],
    ['calculate',650,-158,{label:'Revenue',column:'Amount'}],
    ['preview',650,158,{label:'Pending orders'}],
    ['export',956,-158,{filename:'revenue'}],
    ['export',956,158,{filename:'pending',format:'XLSX'}],
  ],[[0,1],[1,2,'true'],[1,3,'false'],[2,4],[3,5]]),
}
templates.push(ordersTemplate)

export const analyticsTemplate = {
  description:'Explore revenue by region, trends, pivot tables and correlations on 96 sample sales.',
  flow:template('Sales Analytics',[
    ['input',0,0,{source:'sales',label:'Sales data'}],
    ['analytics',330,0,{label:'Revenue insights',by:'Region',across:'Channel',value:'Revenue',predictor:'Units'}],
    ['export',660,0,{filename:'sales-records'}],
  ],[[0,1],[1,2]])
}
templates.push(analyticsTemplate)

export const emptyWorkflow = { name: 'Untitled workflow', nodes: [], edges: [] }
