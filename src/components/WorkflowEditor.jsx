import { ReactFlowProvider } from '@xyflow/react'
import App from '../App'

export default function WorkflowEditor(props) {
  return <ReactFlowProvider><App {...props} /></ReactFlowProvider>
}
