import type { ReactNode } from 'react';

/** Stand-in content for screens built in later phases. */
export function Placeholder({ title, phase, children }: { title: string; phase: number; children?: ReactNode }) {
  return (
    <section className="card">
      <h2>{title}</h2>
      {children}
      <p className="muted">Coming in Phase {phase}.</p>
    </section>
  );
}
