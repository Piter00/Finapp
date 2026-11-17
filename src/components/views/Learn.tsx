'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { lessons } from '@/lib/lessons';

/** Apprendre : les leçons courtes de la V1, en attendant le parcours sur les notions de l'app (lot 7). */
export function Learn() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="stack">
      <header className="home-header">
        <div>
          <span className="muted small">Quelques minutes, sans jargon</span>
          <h1>Apprendre</h1>
        </div>
      </header>
      <p className="note-card">
        Bientôt : un parcours sur les notions de FinApp (rooms, lieux, libre, à clarifier), avec des exemples en F CFA.
      </p>
      {lessons.map((l, i) => (
        <section key={l.title} className="card stack-xs">
          <button
            type="button"
            className="lesson-head"
            aria-expanded={open === i}
            onClick={() => setOpen(open === i ? null : i)}
          >
            <span className="grow">
              <small className="label">
                {l.tag} · {l.minutes} min
              </small>
              <strong>{l.title}</strong>
            </span>
            <ChevronDown size={20} aria-hidden="true" className={open === i ? 'flip' : ''} />
          </button>
          {open === i && <p>{l.body}</p>}
        </section>
      ))}
    </div>
  );
}
