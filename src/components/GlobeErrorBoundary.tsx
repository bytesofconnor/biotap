"use client";

import { Component, type ReactNode } from "react";
import { WEBGL_UNAVAILABLE_COPY, webglAvailable } from "@/lib/webgl";

type Props = {
  children: ReactNode;
};

type State = {
  failed: boolean;
  webglOk: boolean;
};

export function GlobeFallbackCard({ onReload }: { onReload?: () => void }) {
  return (
    <div className="grid h-full min-h-[240px] w-full place-items-center bg-[#00000f] p-6 text-center">
      <div className="topo-card max-w-md rounded-[var(--radius-card)] p-6">
        <p className="font-serif text-2xl text-[var(--ink-primary)]">{WEBGL_UNAVAILABLE_COPY}</p>
        <p className="mt-2 text-sm text-[var(--ink-secondary)]">
          Wallacea needs WebGL to draw the living globe. Reload after enabling graphics acceleration, or try another browser.
        </p>
        <button
          type="button"
          onClick={() => (onReload ? onReload() : window.location.reload())}
          className="btn-primary mt-5 inline-flex min-h-11 items-center rounded-full px-5 py-2 text-sm"
        >
          Reload
        </button>
      </div>
    </div>
  );
}

export class GlobeErrorBoundary extends Component<Props, State> {
  state: State = { failed: false, webglOk: true };

  static getDerivedStateFromError(): Partial<State> {
    return { failed: true };
  }

  componentDidCatch(): void {
    this.setState({ failed: true });
  }

  componentDidMount(): void {
    this.setState({ webglOk: webglAvailable() });
  }

  render() {
    if (this.state.failed || !this.state.webglOk) {
      return <GlobeFallbackCard />;
    }
    return this.props.children;
  }
}
