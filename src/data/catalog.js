// Each entry powers the library, the canvas cards and the properties form.
const score = { key: 'score', label: 'Sample lead score', type: 'number', min: 0, max: 100, value: 85 }

export const operations = ['Sum','Count','Average','Maximum','Minimum','All five']
const choice=(key,label,options)=>({key,label,options,value:options[0]})
const keyField={key:'key',label:'Key column',value:'Auto'}
const pairs=[keyField,{key:'right',label:'Second key',value:'Auto'},choice('order','Connection order',['Original','Reverse'])]
export const catalog = {
  formula:{name:'Formula',group:'Logic',help:'Enter the exact column name or Auto. Percent calculates a share of each row using the constant.',color:'#bd94ff',fields:[
    {key:'column',label:'Numeric column',value:'Auto'},choice('operation','Operation',['Percent','Multiply','Add','Subtract']),
    {key:'factor',label:'Constant',type:'number',min:-1000000,max:1000000,value:10},
    {key:'result',label:'New column',value:'Result'}],summary:c=>c.operation+' · '+c.factor},
  clean:{name:'Clean data',color:'#68d6ee',group:'Prepare',fields:[keyField,{key:'target',label:'Clean column',value:'All'},choice('trim','Trim spaces',['Yes','No']),choice('date','Convert to ISO',['Off','DD/MM/YYYY','MM/DD/YYYY']),{key:'fill',label:'Fill blanks with',value:'Keep blank'},choice('dedupe','Remove duplicates',['Off','Entire row','Key'])],summary:()=> 'Clean rows'},
  check:{name:'Data checks',color:'#ffc07a',group:'Prepare',fields:[keyField,choice('rule','Requirement',['Required','Unique','Numeric'])],summary:c=>c.rule},
  join:{name:'Join files',group:'Prepare',color:'#9fa1ff',fields:[...pairs,choice('mode','Join',['Inner','Left'])],summary:c=>c.mode+' join'},
  compare:{name:'Compare files',group:'Prepare',color:'#ffadd0',fields:[...pairs,{key:'total',label:'Compare totals',value:'Auto'}],summary:()=> 'File comparison'},
  analytics: {
    name:'Advanced Analytics', group:'Analytics', color:'#56e3cc',
    fields:[
      {key:'chart',label:'Chart',value:'Bar',options:['Bar','Pie','Donut','Line','Area','Histogram']},
      {key:'metric',label:'Metric',value:'Sum',options:['Sum','Count','Average','Median','Minimum','Maximum','Distinct']},
      {key:'period',label:'Period',value:'Exact',options:['Exact','Day','Month','Year']},
      {key:'sort',label:'Sort',value:'Highest',options:['Highest','Lowest','Label','Input']},
      ...['by','across','value','predictor'].map(key=>({key,label:key,value:'Auto'}))
    ],
    summary:c=>c.chart+' · '+c.metric+' of '+c.value,
  },
  input: {
    name:'Data input', group:'Triggers', color:'#bc99ff',
    fields:[{key:'source',label:'Source',value:'orders'}],
    summary:c=>c.source==='orders'?'Sample orders':c.source==='leads'?'Sample leads':'Replace file',
  },
  calculate: {
    name:'Calculate', group:'Logic', color:'#bd94ff',
    fields:[{key:'operation',label:'Function',options:operations,value:'Sum'},
      {key:'column',label:'Column',value:'Auto'}],
    summary:c=>c.operation+' · '+c.column,
  },
  preview: {
    name:'Data preview', group:'Actions', color:'#74baff',
    fields:[], summary:()=> 'Inspect records',
  },
  export: {
    name:'Export', group:'Actions', color:'#61dfac',
    fields:[{key:'filename',label:'File name',value:'results'},
      {key:'format',label:'Format',value:'CSV',options:['CSV','XLSX','JSON']}],
    summary:c=>c.filename+'.'+c.format.toLowerCase(),
  },
  webhook: {
    name: 'Webhook', group: 'Triggers', color: '#b79aff',
    help: 'Start with a sample request. Adjust the score to test a different route.',
    fields: [
      { key: 'event', label: 'Event', value: 'New lead received' },
      { key: 'path', label: 'Webhook path', value: '/leads' }, score,
    ],
    summary: c => c.event,
  },
  schedule: {
    name: 'Schedule', group: 'Triggers', color: '#82afff',
    help: 'Preview one scheduled event. No background timer will be created.',
    fields: [
      { key: 'frequency', label: 'Repeat', options: ['Daily', 'Weekdays', 'Weekly'], value: 'Daily' },
      { key: 'time', label: 'At local time', type: 'time', value: '09:00' }, score,
    ],
    summary: c => c.frequency + ' at ' + c.time,
  },
  condition: {
    name: 'Condition', group: 'Logic', color: '#ffb353',
    help: 'Compare the incoming score with a threshold. Only the matching branch runs.',
    fields: [
      { key: 'operator', label: 'Lead score', options: ['≥', '>', '=', '<', '≤'], value: '≥' },
      { key: 'threshold', label: 'Threshold', type: 'number', min: 0, max: 100, value: 70 },
    ],
    summary: c => 'Lead score ' + c.operator + ' ' + c.threshold,
  },
  delay: {
    name: 'Delay', group: 'Logic', color: '#f8cf58',
    help: 'Simulate a pause. The preview fast-forwards through the wait.',
    fields: [
      { key: 'duration', label: 'Duration', type: 'number', min: 1, max: 999, value: 5 },
      { key: 'unit', label: 'Unit', options: ['minutes', 'hours', 'days'], value: 'minutes' },
    ],
    summary: c => 'Wait ' + c.duration + ' ' + (c.duration === 1 ? c.unit.slice(0, -1) : c.unit),
  },
  transform: {
    name: 'Transform', group: 'Logic', color: '#5cd7d9',
    help: 'Adjust the incoming score. The result stays between 0 and 100.',
    fields: [{ key: 'amount', label: 'Score adjustment (−100 to 100)', value: 10, type: 'number', min: -100, max: 100 }],
    summary: c => 'Lead score ' + (c.amount < 0 ? '− ' : '+ ') + Math.abs(c.amount),
  },
  email: {
    name: 'Send email', group: 'Actions', color: '#6cafff',
    help: 'Preview an email using sample details. Messages are never sent.',
    fields: [
      { key: 'to', label: 'Recipient', type: 'email', value: 'lead@example.com' },
      { key: 'subject', label: 'Subject', value: 'Follow-up email' },
      { key: 'message', label: 'Message', type: 'textarea', value: 'Thanks for your interest! Would you like to schedule a quick introduction?' },
    ],
    summary: c => c.subject,
  },
  slack: {
    name: 'Slack', group: 'Actions', color: '#eb94cd',
    help: 'Preview a channel notification with a sample message.',
    fields: [
      { key: 'channel', label: 'Channel', value: '#sales-team' },
      { key: 'message', label: 'Message', type: 'textarea', value: 'A qualified lead is ready for follow-up.' },
    ],
    summary: c => 'Notify ' + c.channel,
  },
  sheets: {
    name: 'Google Sheets', group: 'Actions', color: '#54d89b',
    help: 'Preview a spreadsheet update with the incoming lead score.',
    fields: [
      { key: 'operation', label: 'Action', options: ['Add row', 'Update row'], value: 'Add row' },
      { key: 'sheet', label: 'Sheet name', value: 'Leads' },
    ],
    summary: c => c.operation + (c.operation === 'Add row' ? ' to ' : ' in ') + c.sheet,
  },
  http: {
    name: 'HTTP request', group: 'Actions', color: '#68d6ee',
    help: 'Preview a sample response. No network request will be made.',
    fields: [
      { key: 'method', label: 'Method', options: ['GET', 'POST', 'PUT', 'PATCH'], value: 'GET' },
      { key: 'url', label: 'URL', type: 'url', value: 'https://example.com/leads' },
    ],
    summary: c => c.method + ' ' + c.url.replace(/^https?:\/\//, ''),
  },
}

export const isTrigger = kind => catalog[kind].group === 'Triggers'

export function makeNode(kind, position, defaults = {}, id = crypto.randomUUID()) {
  const definition = catalog[kind]
  const config = { label: definition.name }
  for (const field of definition.fields) config[field.key] = field.value
  return { id, kind, position, config: { ...config, ...defaults } }
}
