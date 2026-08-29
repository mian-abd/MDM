"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="fatal-fallback" role="alert">
      <span aria-hidden>✦</span>
      <h1>The Atelier paused safely.</h1>
      <p>Your raw voice and drawing were not saved. Restart this view to continue with the deterministic quest path.</p>
      <button type="button" className="primary-button" onClick={reset}>Restart the view</button>
    </main>
  );
}
