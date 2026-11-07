import { CalendarDays } from 'lucide-react';

/** Échéances : arrivent au lot 4. */
export function Soon() {
  return (
    <div className="stack">
      <header className="home-header">
        <div>
          <span className="muted small">Bientôt</span>
          <h1>Échéances</h1>
        </div>
      </header>
      <section className="card stack-sm center">
        <span className="big-icon">
          <CalendarDays size={32} aria-hidden="true" />
        </span>
        <h2>Bientôt ici</h2>
        <p className="muted">
          Loyer, dettes à rembourser, abonnements, entrées attendues : tu verras ce qui arrive, avec des rappels à 8 h,
          13 h et 20 h. On construit d’abord des fondations solides.
        </p>
      </section>
    </div>
  );
}
