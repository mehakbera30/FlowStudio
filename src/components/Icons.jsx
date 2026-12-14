import { ChartNoAxesCombined, Eraser, Merge, ListChecks, GitCompare, FileSpreadsheet, Sigma, Table2, Download, Braces, Clock3, Globe, Mail, Split, Timer, Webhook } from 'lucide-react'
import { catalog } from '../data/catalog'

function Slack({ size }) {
  const colors = ['#36C5F0', '#2EB67D', '#ECB22E', '#E01E5A']
  return <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
    {colors.map((color, i) => <g key={color} transform={'rotate(' + i * 90 + ' 16 16)'} fill={color}>
      <path d="M15 8h-3.5A3.5 3.5 0 1 1 15 4.5Z" />
      <rect x="1" y="9" width="14" height="6.5" rx="3.25" />
    </g>)}
  </svg>
}

function Sheets({ size }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#22b573" d="M5 1h10l6 6v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2Z"/>
    <path fill="#b5f6d5" d="M15 1v6h6Z"/>
    <path stroke="white" strokeWidth="1.35" fill="none" d="M7 11h10v7H7zM7 14.5h10M11 11v7"/>
  </svg>
}

const icons = {formula:Sigma,clean:Eraser,join:Merge,compare:GitCompare,check:ListChecks, analytics:ChartNoAxesCombined, input:FileSpreadsheet, calculate:Sigma, preview:Table2, export:Download, webhook: Webhook, schedule: Clock3, condition: Split, delay: Timer,
  transform: Braces, slack: Slack, email: Mail, sheets: Sheets, http: Globe }

export function NodeIcon({ kind, size = 18 }) {
  const Icon = icons[kind]
  return <span className={'node-icon ' + kind} style={{ '--tint': catalog[kind].color }}>
    <Icon size={size} strokeWidth={2} aria-hidden="true" />
  </span>
}

export function IconButton({ label, children, className = '', ...props }) {
  return <button type="button" className={'icon-button ' + className} title={label} aria-label={label} {...props}>
    {children}
  </button>
}
