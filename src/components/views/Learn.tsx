import { ArrowUpRight } from 'lucide-react';
import { lessons } from '@/lib/lessons';

export function Learn({ onOpenLesson }: { onOpenLesson: (index: number) => void }) {
  return (
    <>
      <div className="learn-hero">
        <span className="eyebrow light">APPRENDRE À SON RYTHME</span>
        <h2>
          Quelques minutes aujourd’hui.
          <br />
          Plus de confiance demain.
        </h2>
        <p>Des leçons courtes, claires et sans jargon.</p>
      </div>
      <div className="lesson-grid">
        {lessons.map((l, i) => (
          <button className="lesson-card card" key={l.title} onClick={() => onOpenLesson(i)}>
            <div className="lesson-illustration">
              <span>{l.emoji}</span>
              <i />
            </div>
            <div className="lesson-meta">
              <span>{l.tag}</span>
              <span>{l.minutes} min</span>
            </div>
            <h3>{l.title}</h3>
            <div className="lesson-cta">
              Lire la leçon <ArrowUpRight size={16} />
            </div>
          </button>
        ))}
      </div>
    </>
  );
}
