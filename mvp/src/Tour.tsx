import { useCallback, useEffect, useLayoutEffect, useState, type CSSProperties } from 'react';

/** Visite guidée : on assombrit l'écran et on éclaire un vrai élément de l'app, avec une bulle d'explication. */
const STEPS: { target?: string; title: string; text: string }[] = [
  {
    title: 'Petite visite en 30 secondes',
    text: 'Je te montre où toucher pour noter ton argent et tout retrouver. Tu pourras la revoir dans les Réglages.',
  },
  {
    target: 'hero',
    title: 'Tout ton argent',
    text: 'Ici, la somme de tous tes lieux. Elle bouge toute seule à chaque fois que tu notes quelque chose.',
  },
  {
    target: 'places',
    title: 'Tes lieux',
    text: 'Wave, Orange Money, espèces… Touche un lieu pour voir son historique et vérifier son vrai solde.',
  },
  {
    target: 'plus',
    title: 'Le bouton + : le plus important',
    text: "Touche-le dès que tu dépenses ou reçois de l'argent. Tape le montant, choisis la catégorie et le lieu, puis Enregistrer. 5 secondes.",
  },
  {
    target: 'nav-tx',
    title: 'Tes transactions',
    text: 'Toutes tes dépenses et tes entrées, par catégorie, sur les dates que tu veux.',
  },
  {
    target: 'nav-debts',
    title: 'Prêts',
    text: "Tes dettes (ce que tu dois) et tes créances (ce qu'on te doit), avec une date pour rendre l'argent si tu veux.",
  },
  {
    target: 'nav-dues',
    title: 'Échéances',
    text: 'Loyer, factures, tontine… les dates à ne pas rater, avec un rappel sur ton accueil.',
  },
  {
    target: 'rooms',
    title: 'Les rooms',
    text: 'Tu as une activité ? Crée une room (Boutique, Taxi…) pour séparer son argent de ton argent perso.',
  },
];

type Rect = { top: number; left: number; width: number; height: number };

/** Tout l'écran, moins un rectangle arrondi autour de l'élément montré (règle « evenodd »). */
const veilPath = (r: Rect | null, round: boolean) => {
  const W = window.innerWidth;
  const H = window.innerHeight;
  const outer = `M0 0H${W}V${H}H0Z`;
  if (!r) return outer;
  const rad = Math.min(round ? r.width / 2 : 26, r.width / 2, r.height / 2);
  const { left: x, top: y, width: w, height: h } = r;
  return `${outer}M${x + rad} ${y}H${x + w - rad}A${rad} ${rad} 0 0 1 ${x + w} ${y + rad}V${y + h - rad}A${rad} ${rad} 0 0 1 ${x + w - rad} ${y + h}H${x + rad}A${rad} ${rad} 0 0 1 ${x} ${y + h - rad}V${y + rad}A${rad} ${rad} 0 0 1 ${x + rad} ${y}Z`;
};

export const Tour = ({ name, onDone }: { name: string; onDone: () => void }) => {
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const step = STEPS[i];

  const measure = useCallback(() => {
    if (!step.target) return setRect(null);
    const el = document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`);
    if (!el) return setRect(null);
    const r = el.getBoundingClientRect();
    const pad = 6;
    setRect({ top: r.top - pad, left: r.left - pad, width: r.width + pad * 2, height: r.height + pad * 2 });
  }, [step.target]);

  useLayoutEffect(() => {
    if (step.target) {
      const el = document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`);
      const r = el?.getBoundingClientRect();
      // On fait défiler pour que l'élément soit visible (sauf la barre du bas, toujours visible).
      if (el && r && (r.top < 80 || r.bottom > window.innerHeight - 200) && !step.target.startsWith('nav')) {
        window.scrollTo({ top: window.scrollY + r.top - 110 });
      }
    }
    measure();
  }, [measure, step.target]);

  useEffect(() => {
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, { passive: true });
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure);
    };
  }, [measure]);

  const finish = () => {
    window.scrollTo({ top: 0 });
    onDone();
  };
  const next = () => (i < STEPS.length - 1 ? setI(i + 1) : finish());

  // Bulle sous l'élément s'il est en haut de l'écran, au-dessus sinon.
  const below = rect ? rect.top + rect.height / 2 < window.innerHeight / 2 : false;
  const bubbleStyle: CSSProperties = rect
    ? below
      ? { top: rect.top + rect.height + 14 }
      : { bottom: window.innerHeight - rect.top + 14 }
    : { top: '50%', transform: 'translate(-50%, -50%)' };

  return (
    <div className="tour" role="dialog" aria-modal="true" aria-label="Visite guidée">
      <svg className="tour-veil" width="100%" height="100%" aria-hidden="true">
        <path fill="#030a14" fillOpacity={0.68} fillRule="evenodd" d={veilPath(rect, step.target === 'plus')} />
      </svg>
      {rect && (
        <div
          className="tour-hole"
          style={{
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
            borderRadius: step.target === 'plus' ? '50%' : 26,
          }}
        />
      )}
      <div className="tour-bubble" style={bubbleStyle}>
        <span className="tour-count">{i === 0 ? `Bienvenue ${name}` : `${i} sur ${STEPS.length - 1}`}</span>
        <h2>{step.title}</h2>
        <p>{step.text}</p>
        <div className="row between">
          <button type="button" className="link-btn" onClick={finish}>
            {i === 0 ? 'Plus tard' : 'Passer'}
          </button>
          <button type="button" className="btn btn-sm" onClick={next}>
            {i === 0 ? "C'est parti" : i === STEPS.length - 1 ? 'Terminer' : 'Suivant'}
          </button>
        </div>
      </div>
    </div>
  );
};
