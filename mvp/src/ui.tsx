import { useEffect, type ReactNode } from 'react';
import { parseAmount, short, typedAmount } from './lib';

type IconName =
  | 'home'
  | 'chart'
  | 'plus'
  | 'swap'
  | 'calendar'
  | 'back'
  | 'close'
  | 'settings'
  | 'check'
  | 'book'
  | 'trash'
  | 'chevron'
  | 'target'
  | 'list'
  | 'del'
  | 'camera'
  | 'edit'
  | 'star';

const PATHS: Record<IconName, ReactNode> = {
  home: (
    <>
      <path d="M3 11l9-7 9 7" />
      <path d="M5 10v10h14V10" />
    </>
  ),
  chart: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 3v9l7 4" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  swap: (
    <>
      <path d="M7 7h11l-3-3" />
      <path d="M17 17H6l3 3" />
    </>
  ),
  calendar: (
    <>
      <rect x="4" y="5" width="16" height="15" rx="3" />
      <path d="M8 3v4M16 3v4M4 10h16" />
    </>
  ),
  back: <path d="M15 18l-6-6 6-6" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </>
  ),
  check: <path d="M5 12l5 5L20 7" />,
  book: (
    <>
      <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" />
      <path d="M4 19V5" />
    </>
  ),
  trash: (
    <>
      <path d="M4 7h16M10 11v6M14 11v6" />
      <path d="M6 7l1 13h10l1-13M9 7V4h6v3" />
    </>
  ),
  chevron: <path d="M9 6l6 6-6 6" />,
  target: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1" />
    </>
  ),
  list: (
    <>
      <path d="M8 6h12M8 12h12M8 18h12" />
      <path d="M4 6h.01M4 12h.01M4 18h.01" />
    </>
  ),
  del: (
    <>
      <path d="M21 5H8l-6 7 6 7h13z" />
      <path d="M12 9l6 6M18 9l-6 6" />
    </>
  ),
  camera: (
    <>
      <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  edit: <path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4" />,
  star: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />,
};

export const Icon = ({ name, size = 22 }: { name: IconName; size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {PATHS[name]}
  </svg>
);

export const AmountInput = ({
  value,
  onChange,
  label,
  big,
  autoFocus,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
  big?: boolean;
  autoFocus?: boolean;
}) => (
  <div className={big ? 'amount amount-big' : 'amount'}>
    <input
      aria-label={label}
      inputMode="numeric"
      autoComplete="off"
      placeholder="0"
      value={value}
      autoFocus={autoFocus}
      onChange={(e) => onChange(typedAmount(e.target.value))}
    />
    <span className="amount-unit" aria-hidden="true">
      F
    </span>
  </div>
);

export const Chips = <T extends string>({
  options,
  value,
  onChange,
  label,
  scroll,
}: {
  options: { id: T; label: string }[];
  value: T | '';
  onChange: (v: T) => void;
  label: string;
  /** Une seule ligne qui défile sur le côté (pour gagner de la place). */
  scroll?: boolean;
}) => (
  <div className={scroll ? 'chips scroll' : 'chips'} role="group" aria-label={label}>
    {options.map((o) => (
      <button
        type="button"
        key={o.id}
        className={value === o.id ? 'chip on' : 'chip'}
        aria-pressed={value === o.id}
        onClick={() => onChange(o.id)}
      >
        {o.label}
      </button>
    ))}
  </div>
);

export const Sheet = ({
  title,
  onClose,
  children,
  footer,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) => {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="grab" aria-hidden="true" />
        <div className="sheet-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" aria-label="Fermer" onClick={onClose}>
            <Icon name="close" size={20} />
          </button>
        </div>
        <div className="sheet-body">{children}</div>
        {footer && <div className="sheet-foot">{footer}</div>}
      </div>
    </div>
  );
};

export const PageHead = ({ title, onBack, sub }: { title: string; onBack: () => void; sub?: string }) => (
  <div className="page-head">
    <button type="button" className="icon-btn" aria-label="Retour" onClick={onBack}>
      <Icon name="back" size={20} />
    </button>
    <div>
      {sub && <p className="muted small">{sub}</p>}
      <h1>{title}</h1>
    </div>
  </div>
);

export const Bar = ({ pct, tone = 'green' }: { pct: number; tone?: 'green' | 'amber' | 'light' | 'blue' }) => (
  <div className={`bar bar-${tone}`}>
    <div style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
  </div>
);

export const Field = ({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) => (
  <div className="field" role="group" aria-label={label}>
    <span className="field-label" aria-hidden="true">
      {label}
    </span>
    {children}
    {hint && <span className="field-hint">{hint}</span>}
  </div>
);

/** Grand montant + pavé numérique intégré (pas de clavier du téléphone). */
export const AmountDisplay = ({ value, label }: { value: string; label: string }) => (
  <div className="amount-display" role="status" aria-label={label}>
    <span className={value ? '' : 'placeholder'}>{value || '0'}</span>
    <span className="amount-display-unit"> F</span>
    <i className="caret" aria-hidden="true" />
  </div>
);

export const Keypad = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => {
  const press = (k: string) => {
    if (k === 'del') {
      const digits = String(parseAmount(value)).slice(0, -1);
      onChange(digits && digits !== '0' ? typedAmount(digits) : '');
      return;
    }
    const digits = `${value ? parseAmount(value) : ''}${k}`;
    if (digits.length > 11) return;
    const n = parseAmount(digits);
    onChange(n ? short(n) : '');
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') press('del');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  return (
    <div className="keypad" role="group" aria-label="Pavé numérique">
      {['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', 'del'].map((k) => (
        <button type="button" key={k} className="key" aria-label={k === 'del' ? 'Effacer' : k} onClick={() => press(k)}>
          {k === 'del' ? <Icon name="del" size={22} /> : k}
        </button>
      ))}
    </div>
  );
};

export const Avatar = ({ name, photo, size = 44 }: { name: string; photo?: string; size?: number }) => (
  <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.42 }}>
    {photo ? <img src={photo} alt="" /> : (name.trim().charAt(0) || 'F').toUpperCase()}
  </span>
);

/** Anneau de progression (objectifs). */
export const Ring = ({ pct, size = 58 }: { pct: number; size?: number }) => (
  <span className="ring" style={{ width: size, height: size, ['--p' as string]: Math.max(0, Math.min(100, pct)) }}>
    <span>{Math.round(pct)} %</span>
  </span>
);

/** Petite pastille « Pro · bientôt ». */
export const ProNote = ({ children }: { children: ReactNode }) => (
  <p className="pro-note">
    <span className="pro-badge">
      <Icon name="star" size={13} /> Pro
    </span>
    <span>{children}</span>
  </p>
);
