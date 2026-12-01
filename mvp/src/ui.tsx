import { useEffect, type ReactNode } from 'react';
import { typedAmount } from './lib';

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
  | 'target';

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
}: {
  options: { id: T; label: string }[];
  value: T | '';
  onChange: (v: T) => void;
  label: string;
}) => (
  <div className="chips" role="group" aria-label={label}>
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

export const Sheet = ({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) => {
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
        <div className="sheet-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" aria-label="Fermer" onClick={onClose}>
            <Icon name="close" size={20} />
          </button>
        </div>
        <div className="sheet-body">{children}</div>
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

export const Bar = ({ pct, tone = 'green' }: { pct: number; tone?: 'green' | 'amber' | 'light' }) => (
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
