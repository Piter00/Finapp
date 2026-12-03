import { useState } from 'react';
import { PERSO, PLACE_PRESETS, parseAmount, today, type Goal, type Place } from './lib';
import type { Actions } from './store';
import { AmountInput, Chips, Field, Icon } from './ui';

type Draft = { name: string; color: string; amount: string; on: boolean; exact: boolean };

export const Onboarding = ({ actions }: { actions: Actions }) => {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [drafts, setDrafts] = useState<Draft[]>(
    PLACE_PRESETS.map((p) => ({
      ...p,
      amount: '',
      on: p.name === 'Wave' || p.name === 'Espèces',
      exact: true,
    })),
  );
  const [custom, setCustom] = useState('');
  const [goalType, setGoalType] = useState<Goal['type'] | ''>('');
  const [goalLabel, setGoalLabel] = useState('');
  const [target, setTarget] = useState('');
  const [weekly, setWeekly] = useState('');

  const chosen = drafts.filter((d) => d.on);
  const patch = (i: number, p: Partial<Draft>) => setDrafts((ds) => ds.map((d, j) => (j === i ? { ...d, ...p } : d)));

  const finish = () => {
    const places: Omit<Place, 'id'>[] = chosen.map((d) => ({
      name: d.name,
      color: d.color,
      startRoom: PERSO,
      start: parseAmount(d.amount),
      checkedAt: d.exact ? today() : null,
    }));
    const goal: Omit<Goal, 'id'> | null = goalType
      ? {
          type: goalType,
          label:
            goalType === 'dettes'
              ? 'Sortir de mes dettes'
              : goalType === 'epargne'
                ? goalLabel.trim() || 'Mettre de côté'
                : 'Y voir clair',
          target: parseAmount(target),
          weekly: parseAmount(weekly),
          saved: [],
        }
      : null;
    actions.finishOnboarding(name.trim(), places, goal);
  };

  return (
    <main className="onb">
      <div className="onb-dots" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={i <= step ? 'on' : ''} />
        ))}
      </div>

      {step === 0 && (
        <section className="onb-step">
          <div className="logo">F</div>
          <h1>Bienvenue sur FinApp</h1>
          <p className="lead">
            Sache où est ton argent, où il part, qui te doit et à qui tu dois. Fixe-toi un objectif, et suis ton plan.
          </p>
          <ul className="onb-list">
            <li>Noter une dépense prend 5 secondes.</li>
            <li>Tes dettes, sans jugement.</li>
            <li>Tes données restent sur ton téléphone. Rien n'est envoyé ailleurs.</li>
          </ul>
          <p className="muted small">Version de test. Merci de l'essayer et de dire à Pierre ce que tu en penses.</p>
          <button type="button" className="btn" onClick={() => setStep(1)}>
            Commencer
          </button>
        </section>
      )}

      {step === 1 && (
        <section className="onb-step">
          <h1>Comment tu t'appelles ?</h1>
          <Field label="Ton prénom">
            <input
              className="input"
              aria-label="Ton prénom"
              value={name}
              autoFocus
              autoComplete="given-name"
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex. Awa"
            />
          </Field>
          <button type="button" className="btn" disabled={!name.trim()} onClick={() => setStep(2)}>
            Continuer
          </button>
        </section>
      )}

      {step === 2 && (
        <section className="onb-step">
          <h1>Où est ton argent ?</h1>
          <p className="lead">
            Choisis tes lieux et indique combien il y a dedans aujourd'hui. Un ordre d'idée suffit.
          </p>
          <div className="chips">
            {drafts.map((d, i) => (
              <button
                type="button"
                key={d.name + i}
                className={d.on ? 'chip on' : 'chip'}
                aria-pressed={d.on}
                onClick={() => patch(i, { on: !d.on })}
              >
                {d.name}
              </button>
            ))}
          </div>
          <div className="row gap">
            <input
              className="input"
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              placeholder="Autre lieu (ex. Tontine, Coffre)"
              aria-label="Autre lieu"
            />
            <button
              type="button"
              className="btn btn-ghost"
              disabled={!custom.trim()}
              onClick={() => {
                setDrafts((ds) => [
                  ...ds,
                  { name: custom.trim(), color: '#9B4DCA', amount: '', on: true, exact: true },
                ]);
                setCustom('');
              }}
            >
              Ajouter
            </button>
          </div>
          {drafts.map((d, i) =>
            d.on ? (
              <div className="card place-draft" key={'a' + d.name + i}>
                <div className="row between">
                  <span className="place-name">
                    <span className="dot" style={{ background: d.color }}>
                      {d.name.charAt(0)}
                    </span>
                    {d.name}
                  </span>
                  <AmountInput label={`Solde ${d.name}`} value={d.amount} onChange={(v) => patch(i, { amount: v })} />
                </div>
                <Chips
                  label="Précision"
                  value={d.exact ? 'exact' : 'estime'}
                  onChange={(v) => patch(i, { exact: v === 'exact' })}
                  options={[
                    { id: 'exact', label: "J'ai vérifié" },
                    { id: 'estime', label: 'À peu près' },
                  ]}
                />
              </div>
            ) : null,
          )}
          <button type="button" className="btn" disabled={!chosen.length} onClick={() => setStep(3)}>
            Continuer
          </button>
        </section>
      )}

      {step === 3 && (
        <section className="onb-step">
          <h1>Ton objectif</h1>
          <p className="lead">Qu'est-ce qui compte le plus pour toi en ce moment ?</p>
          <div className="choice-list">
            {(
              [
                ['dettes', 'Sortir de mes dettes', 'Tu notes ce que tu dois et à qui. FinApp suit tes remboursements.'],
                [
                  'epargne',
                  'Mettre de côté pour un projet',
                  "Une moto, un loyer d'avance, un fonds pour les coups durs…",
                ],
                ['clarte', 'Juste y voir clair', 'Savoir où est ton argent et où il part, sans objectif chiffré.'],
              ] as const
            ).map(([id, title, help]) => (
              <button
                type="button"
                key={id}
                className={goalType === id ? 'choice on' : 'choice'}
                aria-pressed={goalType === id}
                onClick={() => setGoalType(id)}
              >
                <span className="choice-title">
                  <Icon name={goalType === id ? 'check' : 'target'} size={18} /> {title}
                </span>
                <span className="muted small">{help}</span>
              </button>
            ))}
          </div>
          {goalType === 'epargne' && (
            <>
              <Field label="Pour quoi ?">
                <input
                  className="input"
                  aria-label="Pour quoi"
                  value={goalLabel}
                  onChange={(e) => setGoalLabel(e.target.value)}
                  placeholder="Ex. Fonds pour les coups durs"
                />
              </Field>
              <Field label="Combien en tout ?">
                <AmountInput label="Montant à atteindre" value={target} onChange={setTarget} />
              </Field>
            </>
          )}
          {(goalType === 'epargne' || goalType === 'dettes') && (
            <Field
              label="Combien peux-tu y mettre chaque semaine ?"
              hint="FinApp calcule quand tu auras fini. Tu pourras le changer."
            >
              <AmountInput label="Montant par semaine" value={weekly} onChange={setWeekly} />
            </Field>
          )}
          <button
            type="button"
            className="btn"
            disabled={!goalType || (goalType === 'epargne' && !parseAmount(target))}
            onClick={finish}
          >
            C'est parti
          </button>
          {goalType === 'dettes' && <p className="muted small">Ensuite, ajoute tes dettes dans l'onglet Dettes.</p>}
        </section>
      )}

      {step > 0 && (
        <button type="button" className="link-btn" onClick={() => setStep(step - 1)}>
          Retour
        </button>
      )}
    </main>
  );
};
