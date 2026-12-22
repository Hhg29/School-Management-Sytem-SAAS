import { Component } from 'react';

// Stops a rendering bug from leaving the user with a blank white screen
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error, info) {
    console.error('Unhandled UI error:', error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <div className="flex min-h-screen items-center justify-center bg-paper px-6">
        <div className="panel max-w-md p-8 text-center">
          <h1 className="text-xl">This page hit a problem</h1>
          <p className="mt-2 text-sm text-ink-muted">
            Your data is safe. Reload the page to continue, and tell the school office if it keeps happening.
          </p>
          <button type="button" className="btn btn-primary mt-6" onClick={() => window.location.reload()}>
            Reload page
          </button>
        </div>
      </div>
    );
  }
}
