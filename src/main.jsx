import React from 'react'
import { createRoot } from 'react-dom/client'
import '@xyflow/react/dist/style.css'
import './styles.css'
import Access from './components/Access'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Access/>
  </React.StrictMode>
)
