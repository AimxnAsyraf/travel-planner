import { Component, type ComponentChildren } from 'preact';
import { ms } from '../i18n/ms';

interface State { error: unknown }

/** Last line of defence: a view that throws shows a Malay message instead of a blank page. */
export class ErrorBoundary extends Component<{ children: ComponentChildren }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: unknown): State {
    return { error };
  }

  render() {
    if (!this.state.error) return this.props.children;
    // Full page load (data-native skips preact-router) so the app starts clean.
    return (
      <div class="view empty" role="alert">
        <p>{ms.crash}</p>
        <a class="btn" href="/" data-native>{ms.crashHome}</a>
      </div>
    );
  }
}
