import {
  ArrowDownRight,
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  Lightbulb,
  PiggyBank,
  Sparkles,
  Target,
  Wallet,
} from 'lucide-react';
import { goalContributions } from '@/lib/finance';
import { money, percent, shortMoney } from '@/lib/format';
import { CardTitle, Empty, Progress, Stat } from '../ui';
import type { ViewProps } from './types';

export function Dashboard({ data, summary, onNavigate, openEntry }: ViewProps) {
  const { balance, income, expense, categoryTotals, chart, donutGradient, insights } = summary;
  return (
    <>
      <div className="stats">
        <Stat icon={Wallet} tone="blue" title="Solde total" value={money(balance)} foot="Tous vos comptes" />
        <Stat icon={ArrowUpRight} tone="green" title="Revenus du mois" value={money(income)} foot="Ce mois-ci" />
        <Stat
          icon={ArrowDownRight}
          tone="red"
          title="Dépenses du mois"
          value={money(expense)}
          foot={income ? `${percent(expense, income)} % des revenus` : 'Ce mois-ci'}
        />
        <Stat
          icon={PiggyBank}
          tone="sky"
          title="Épargne déclarée"
          value={money(data.profile.initial_savings)}
          foot="Votre réserve initiale"
        />
      </div>

      <div className="dashboard-grid">
        <section className="card spend-card">
          <CardTitle
            title="Mes dépenses ce mois-ci"
            action="Voir le détail"
            onClick={() => onNavigate('transactions')}
          />
          <div className="spend-body">
            <div className="donut" style={{ background: donutGradient }}>
              <div>
                <strong>{shortMoney(expense)}</strong>
                <small>F CFA</small>
              </div>
            </div>
            <div className="legend">
              {categoryTotals.length ? (
                categoryTotals.slice(0, 5).map((x, i) => (
                  <div key={x.category}>
                    <span className={`dot dot-${i}`} />
                    <span>{x.category}</span>
                    <strong>{shortMoney(x.total)}</strong>
                    <small>{percent(x.total, expense)} %</small>
                  </div>
                ))
              ) : (
                <p className="muted">Vos dépenses apparaîtront ici.</p>
              )}
            </div>
          </div>
        </section>

        <section className="card trend-card">
          <CardTitle title="Votre trajectoire" action="Voir mes comptes" onClick={() => onNavigate('accounts')} />
          <div className="trend">
            <div className="trend-value">
              {money(balance)}
              <span>Solde actuel</span>
            </div>
            <svg viewBox="0 0 500 175" preserveAspectRatio="none" aria-label="Évolution calculée du solde">
              <defs>
                <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                  <stop stopColor="#22bc93" stopOpacity=".28" />
                  <stop offset="1" stopColor="#22bc93" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={chart.area} fill="url(#fill)" />
              <path d={chart.line} fill="none" stroke="#16a77c" strokeWidth="3" />
            </svg>
            <div className="trend-labels">
              <span>Début</span>
              <span>Ce mois</span>
              <span>Aujourd’hui</span>
            </div>
            <p className="fine">Calculé à partir des soldes initiaux et des mouvements saisis.</p>
          </div>
        </section>
      </div>

      <div className="dashboard-grid lower">
        <section className="card">
          <CardTitle title="Mes objectifs" action="Voir tous" onClick={() => onNavigate('goals')} />
          <div className="goal-mini-grid">
            {data.goals.slice(0, 3).map((g) => {
              const amount = goalContributions(data, g.id);
              const target = Number(g.target_amount);
              return (
                <div className="goal-mini" key={g.id}>
                  <div className="goal-icon">
                    <Target size={18} />
                  </div>
                  <strong>{g.name}</strong>
                  <Progress value={amount} max={target} />
                  <small>
                    {shortMoney(amount)} / {shortMoney(target)} <b>{percent(amount, target)} %</b>
                  </small>
                </div>
              );
            })}
            {!data.goals.length && (
              <Empty
                text="Votre premier objectif commence ici."
                action="Créer un objectif"
                onClick={() => openEntry('goal')}
              />
            )}
          </div>
        </section>

        <section className="card tip-card">
          <span className="tip-icon">
            <Lightbulb size={21} />
          </span>
          <div>
            <b>Conseil du jour</b>
            <h3>
              Un petit geste aujourd’hui,
              <br />
              un grand impact demain !
            </h3>
            <p>Essayez de mettre de côté un montant réaliste à votre rythme.</p>
            <button className="primary small" onClick={() => onNavigate('learn')}>
              En savoir plus <ChevronRight size={15} />
            </button>
          </div>
        </section>
      </div>

      <section className="learn-banner">
        <div className="banner-icon">
          <BookOpen size={28} />
        </div>
        <div>
          <h3>Apprendre avec FinApp</h3>
          <p>Des conseils simples et des leçons courtes pour améliorer votre vie financière, à votre rythme.</p>
          <button className="white-btn" onClick={() => onNavigate('learn')}>
            Voir les leçons <ArrowUpRight size={15} />
          </button>
        </div>
        <div className="banner-shape" />
      </section>

      <section className="insight-row">
        {insights.map((s, i) => (
          <div className="insight" key={i}>
            <Sparkles size={18} />
            {s}
          </div>
        ))}
      </section>
    </>
  );
}
