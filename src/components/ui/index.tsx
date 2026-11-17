'use client';

import { ChevronLeft, Delete, ImagePlus, X } from 'lucide-react';
import { useRef, type ReactNode } from 'react';
import { monogram } from '@/lib/format';

export function Brand() {
  return (
    <div className="brand">
      <svg width="34" height="24" viewBox="0 0 44 30" fill="none" aria-hidden="true">
        <path
          d="M3 15 22 3l19 12"
          stroke="currentColor"
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M8 12v15h28V12" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <strong>FinApp</strong>
    </div>
  );
}

export function Toast({ message }: { message: string }) {
  return message ? (
    <div className="toast" role="status">
      {message}
    </div>
  ) : null;
}

/** En-tête d'un écran secondaire : retour, titre et sous-titre. */
export function ScreenHeader({
  title,
  subtitle,
  onBack,
  action,
}: {
  title: string;
  subtitle?: string;
  onBack: () => void;
  action?: ReactNode;
}) {
  return (
    <header className="screen-header">
      <button type="button" className="icon-btn" onClick={onBack} aria-label="Retour">
        <ChevronLeft size={22} />
      </button>
      <div className="grow">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}

/** Pastille d'un lieu, d'une room ou d'un floor : image si présente, sinon couleur et monogramme. */
export function Avatar({
  name,
  color,
  src,
  size = 42,
  round = false,
}: {
  name: string;
  color: string;
  src?: string | null;
  size?: number;
  round?: boolean;
}) {
  const style = { width: size, height: size, background: color, borderRadius: round ? '50%' : Math.round(size * 0.31) };
  return (
    <span className="avatar" style={style} aria-hidden="true">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" />
      ) : (
        <span style={{ fontSize: Math.round(size * (name.length > 1 ? 0.32 : 0.38)) }}>{monogram(name)}</span>
      )}
    </span>
  );
}

export type ChipOption<T extends string> = { value: T; label: string };

/** Liste de choix en pastilles. `allowNone` permet de désélectionner. */
export function Chips<T extends string>({
  options,
  value,
  onChange,
  allowNone = false,
  label,
}: {
  options: ChipOption<T>[];
  value: T | null;
  onChange: (v: T | null) => void;
  allowNone?: boolean;
  label: string;
}) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            type="button"
            key={o.value}
            className={on ? 'chip on' : 'chip'}
            aria-pressed={on}
            onClick={() => onChange(on && allowNone ? null : o.value)}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Onglets segmentés (Sortie / Entrée / Transfert…). */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: ChipOption<T>[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          type="button"
          key={o.value}
          className={o.value === value ? 'on' : ''}
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Clavier numérique avec « 000 » et effacement. La valeur est une chaîne de chiffres. */
export function Keypad({ value, onChange, max = 10 }: { value: string; onChange: (v: string) => void; max?: number }) {
  const press = (k: string) => {
    if (k === 'del') return onChange(value.slice(0, -1));
    const next = (value === '0' ? '' : value) + k;
    if (next.replace(/^0+/, '').length <= max) onChange(next.replace(/^0+(?=\d)/, ''));
  };
  return (
    <div className="keypad">
      {['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', 'del'].map((k) => (
        <button key={k} type="button" onClick={() => press(k)} aria-label={k === 'del' ? 'Effacer' : k}>
          {k === 'del' ? <Delete size={24} /> : k}
        </button>
      ))}
    </div>
  );
}

/** Champ de montant en chiffres seulement (clavier numérique du téléphone). */
export function AmountInput({
  value,
  onChange,
  label,
  placeholder = '0',
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
  placeholder?: string;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <span className="amount-input">
        <input
          // Pas d'attribut `pattern` : la valeur affichée contient des espaces (« 15 000 »), ce qui
          // bloquerait l'envoi des formulaires. Le clavier numérique vient d'`inputMode`.
          inputMode="numeric"
          value={value ? Number(value).toLocaleString('fr-FR').replace(/ /g, ' ') : ''}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 10))}
        />
        <b>F</b>
      </span>
    </label>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="empty">{children}</p>;
}

/** Bouton d'import d'image (photo ou logo), avec « Retirer » quand une image est choisie. */
export function ImagePicker({
  hasImage,
  busy,
  onPick,
  onClear,
  label = 'Photo ou logo',
}: {
  hasImage: boolean;
  busy?: boolean;
  onPick: (file: File) => void;
  onClear: () => void;
  label?: string;
}) {
  const file = useRef<HTMLInputElement>(null);
  return (
    <div className="row wrap">
      <button type="button" className="outline small" onClick={() => file.current?.click()} disabled={busy}>
        <ImagePlus size={18} aria-hidden="true" /> {hasImage ? 'Changer l’image' : label}
      </button>
      {hasImage && (
        <button type="button" className="ghost small" onClick={onClear} disabled={busy}>
          <X size={16} aria-hidden="true" /> Retirer
        </button>
      )}
      <input
        ref={file}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) onPick(f);
        }}
      />
    </div>
  );
}
