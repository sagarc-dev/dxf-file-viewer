'use client'

import { Component } from 'react'

export default class ErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { error: null } }
  static getDerivedStateFromError(error) { return { error } }
  componentDidCatch(error, info) { console.error('DXF Viewer error:', error, info) }

  render() {
    if (this.state.error) {
      return (
        <div className="flex flex-col items-center justify-center h-full gap-4 p-8 text-center">
          <div className="w-12 h-12 rounded-xl bg-panel border border-red-900/50 flex items-center justify-center">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#f87171" strokeWidth="1.5">
              <circle cx="10" cy="10" r="8"/><path d="M10 6v4M10 14h.01" strokeLinecap="round"/>
            </svg>
          </div>
          <div>
            <p className="text-text font-medium mb-1">Rendering error</p>
            <p className="text-text-dim text-sm max-w-sm">{this.state.error.message}</p>
          </div>
          <button onClick={() => this.setState({ error: null })}
            className="px-4 py-2 rounded-lg border border-border text-text-dim hover:text-text hover:border-muted text-sm transition-colors">
            Try again
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
