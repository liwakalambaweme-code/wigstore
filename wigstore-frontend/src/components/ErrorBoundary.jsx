import { Component } from 'react';

// last safety net: if any screen crashes, show a calm message instead of a blank page
export default class ErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error) { console.error(error); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div style={{ padding: '3rem 1.25rem', textAlign: 'center' }}>
        <h1 style={{ fontSize: '1.25rem' }}>Something went wrong</h1>
        <p>Please reload the page. If it keeps happening, contact the shop.</p>
        <button type="button" onClick={() => { window.location.href = '/'; }}>Back to the shop</button>
      </div>
    );
  }
}
