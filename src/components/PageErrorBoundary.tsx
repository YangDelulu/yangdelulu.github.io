import { Component } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export default class PageErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (this.state.failed) {
      return (
        <div className="page-message" role="alert">
          <h1>This page couldn't load</h1>
          <p>Try reloading, or return home to open another page.</p>
          <button onClick={() => window.location.reload()}>Reload</button>{' '}
          <Link to="/">Return home</Link>
        </div>
      )
    }
    return this.props.children
  }
}
