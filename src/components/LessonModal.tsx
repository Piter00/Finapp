import { ChevronRight, X } from 'lucide-react';
import type { Lesson } from '@/lib/lessons';

export function LessonModal({ lesson, onClose }: { lesson: Lesson; onClose: () => void }) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <article className="modal-card lesson-modal">
        <button className="icon-btn lesson-close" onClick={onClose}>
          <X size={20} />
        </button>
        <div className="lesson-illustration">
          <span>{lesson.emoji}</span>
          <i />
        </div>
        <span className="eyebrow">
          {lesson.tag} · {lesson.minutes} MIN
        </span>
        <h2>{lesson.title}</h2>
        <p>{lesson.body}</p>
        <button className="primary" onClick={onClose}>
          J’ai compris <ChevronRight size={16} />
        </button>
      </article>
    </div>
  );
}
