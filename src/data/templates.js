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

export const discountTemplate={
  description:'Open Discount rule and change 5000 to 3000 to preview who qualifies and the cost.',
  flow:template('Discount impact',[
    ['input',0,0,{label:'Shop orders'}],
    ['condition',325,0,{label:'Discount rule',amountField:'Amount',rate:10,group:{mode:'AND',rules:[{field:'Amount',op:'>',value:'5000'}]}}],
    ['calculate',665,-145,{label:'Eligible value',column:'Amount'}],
    ['preview',665,145,{label:'Outside the offer'}],
    ['export',990,-145,{filename:'eligible-total'}],
  ],[[0,1],[1,2,'true'],[1,3,'false'],[2,4]])
}
templates.push({
  description:'Clean customer names, match orders to customers and inspect unmatched keys.',
  flow:template('Customer lookup',[
    ['input',0,-145,{label:'Orders'}],
    ['input',0,145,{label:'Customers',source:'customers'}],
    ['clean',305,145,{label:'Clean names'}],
    ['join',625,0,{label:'Match by name',key:'Name',right:'Name',mode:'Left'}],
    ['check',945,0,{label:'Check email',key:'Email'}],
  ],[[1,2],[0,3],[2,3],[3,4]])
})
templates.push({
  description:'Match two order lists by ID to find additions, removals and changes to the total.',
  flow:template('Compare months',[
    ['input',0,-145,{label:'Previous month',source:'previous'}],
    ['input',0,145,{label:'Current month'}],
    ['compare',345,0,{key:'Order',right:'Order',total:'Amount'}],
    ['export',680,0,{filename:'order-changes'}],
  ],[[0,2],[1,2],[2,3]])
})
templates.push(discountTemplate)
export const emptyWorkflow = { name: 'Untitled workflow', nodes: [], edges: [] }
