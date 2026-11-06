import { ArrowUpRight, Target, type LucideIcon } from 'lucide-react';

export function Brand({ large = false }: { large?: boolean }) {
  return (
    <div className={`brand ${large ? 'large' : ''}`}>
      <div className="brand-mark">
        <span />
        <span />
      </div>
      <div>
        <strong>
          Fin<span>App</span>
        </strong>
        {large && <small>Votre argent. Une vie plus libre.</small>}
      </div>
    </div>
  );
}

export function Stat({
  icon: Icon,
  tone,
  title,
  value,
  foot,
}: {
  icon: LucideIcon;
  tone: string;
  title: string;
  value: string;
  foot: string;
}) {
  return (
    <div className="stat card">
      <div className={`stat-icon ${tone}`}>
        <Icon size={22} />
      </div>
      <div>
        <span>{title}</span>
        <strong>{value}</strong>
        <small>{foot}</small>
      </div>
    </div>
  );
}

export function CardTitle({ title, action, onClick }: { title: string; action: string; onClick: () => void }) {
  return (
    <div className="card-title">
      <h2>{title}</h2>
      <button onClick={onClick}>
        {action} <ArrowUpRight size={15} />
      </button>
    </div>
  );
}

export function Progress({ value, max, warn = false }: { value: number; max: number; warn?: boolean }) {
  return (
    <div className="progress">
      <span className={warn ? 'warn' : ''} style={{ width: `${Math.min(100, max ? (value / max) * 100 : 0)}%` }} />
    </div>
  );
}

export function Empty({ text, action, onClick }: { text: string; action: string; onClick: () => void }) {
  return (
    <div className="empty">
      <Target size={27} />
      <p>{text}</p>
      <button className="text-link" onClick={onClick}>
        {action} <ArrowUpRight size={15} />
      </button>
    </div>
  );
}

export function Toast({ message }: { message: string }) {
  return message ? <div className="toast">{message}</div> : null;
}
