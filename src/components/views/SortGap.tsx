'use client';

import { useMemo, useState } from 'react';
import { Check, History, PencilLine, Plus, X } from 'lucide-react';
import { gapRest, restartFrom } from '@/lib/gap';
import { money, shortDate, shortMoney } from '@/lib/format';
import { blankMovement, justBefore } from '@/lib/movements';
import { startOf } from '@/lib/corrections';
import { gapCandidates } from '@/lib/history';
import { gapSuggestions, richestRoom } from '@/lib/treasury';
import type { MovementInput } from '@/lib/types';
import { AmountInput, Chips, ScreenHeader } from '../ui';
import { MovementList } from './MovementList';
import type { ViewProps } from './types';

type Found = { label: string; amount: number; estimated: boolean };

/**
 * Ranger un écart (écran 1.9) : se souvenir (sorties habituelles, frais, « J'ai retrouvé autre chose »),
 * regarder la source, puis ranger le reste en dépense ou entrée non identifiée, ou le laisser à clarifier.
 */
export function SortGap({ app, data, ledger, go, back, run, placeId }: ViewProps & { placeId: string }) {
  const state = ledger.placeById.get(placeId);
  const suggestions = useMemo(() => (state ? gapSuggestions(ledger, placeId) : []), [ledger, placeId, state]);
  const [picked, setPicked] = useState<Record<string, boolean>>({});
  const [found, setFound] = useState<Found[]>([]);
  const [form, setForm] = useState(false);
  const [label, setLabel] = useState('');
  const [amount, setAmount] = useState('');
  const [estimated, setEstimated] = useState(false);
  const [restTo, setRestTo] = useState<string | null>(ledger.personal?.id || ledger.rooms[0]?.id || null);
  const [busy, setBusy] = useState(false);
  const [typo, setTypo] = useState(false);

  if (!state || !state.knownCheck) return <p className="empty">Ce lieu n’a pas encore de solde vérifié.</p>;
  const { place, knownCheck } = state;
  const gap = state.gap;
  const start = startOf(ledger, place.id);
  const sign = gap < 0 ? -1 : 1;
  const missingOut = gap < 0;
  const previous = data.checks
    .filter((c) => c.place_id === place.id && c.status !== 'unknown' && c.id !== knownCheck.id)
    .sort((a, b) => new Date(b.checked_at).getTime() - new Date(a.checked_at).getTime())[0];
  const period = previous
    ? `du ${shortDate(previous.checked_at)} au ${shortDate(knownCheck.checked_at)}`
    : `jusqu’au ${shortDate(knownCheck.checked_at)}`;

  const shown = missingOut ? suggestions : [];
  const foundTotal =
    shown.filter((s) => picked[s.id]).reduce((n, s) => n + s.amount, 0) + found.reduce((n, f) => n + f.amount, 0);
  const rest = Math.abs(gap) - foundTotal;
  const roomOptions = [
    ...ledger.rooms.map((r) => ({ value: r.id, label: r.name })),
    { value: 'later', label: 'Laisser à clarifier' },
  ];

  const addFound = () => {
    const value = Number(amount);
    if (!value) return;
    setFound((f) => [
      ...f,
      { label: label.trim() || (missingOut ? 'Sortie retrouvée' : 'Entrée retrouvée'), amount: value, estimated },
    ]);
    setForm(false);
    setLabel('');
    setAmount('');
    setEstimated(false);
  };

  const save = async () => {
    if (!restTo && rest > 0) return;
    setBusy(true);
    const at = justBefore(knownCheck.checked_at);
    const fallback = restTo && restTo !== 'later' ? restTo : ledger.personal?.id || null;
    const items: MovementInput[] = [];
    for (const s of shown.filter((x) => picked[x.id]))
      items.push({
        ...blankMovement('expense', { occurred_at: at, category: s.category, source: 'gap' }),
        entries: [{ place_id: place.id, room_id: s.roomId || fallback, amount: -s.amount }],
      });
    for (const f of found)
      items.push({
        ...blankMovement(missingOut ? 'expense' : 'income', {
          occurred_at: at,
          note: f.label.slice(0, 500),
          category: 'Autres',
          amount_estimated: f.estimated,
          source: 'gap',
        }),
        entries: [{ place_id: place.id, room_id: fallback, amount: sign * f.amount }],
      });
    if (rest > 0 && restTo && restTo !== 'later') items.push(gapRest(state, restTo, sign * rest));
    const ok = await run(
      () => app.saveMovements(items),
      rest > 0 && restTo === 'later' ? 'Enregistré. Le reste attend dans « à clarifier ».' : 'Écart rangé',
    );
    setBusy(false);
    if (ok) back();
  };

  const restart = async () => {
    const roomId = richestRoom(ledger, place.id);
    if (!roomId) return;
    setBusy(true);
    const ok = await run(() => app.saveMovements([restartFrom(state, roomId)]), `${place.name} est à jour`);
    setBusy(false);
    if (ok) back();
  };

  if (gap === 0)
    return (
      <div className="stack">
        <ScreenHeader title="Ranger un écart" subtitle={place.name} onBack={back} />
        <p className="empty">Rien à ranger : {place.name} est juste.</p>
      </div>
    );

  if (state.firstKnown)
    return (
      <div className="stack">
        <ScreenHeader title="Ton solde de départ" subtitle={place.name} onBack={back} />
        <section className="card soft-card stack-xs">
          <strong className="figure xl">{money(gap)}</strong>
          <p>C’est la première fois qu’on connaît le solde de {place.name}. À quelle room appartient cet argent ?</p>
        </section>
        <Chips label="Room" value={restTo} onChange={setRestTo} options={roomOptions} />
        <button type="button" className="primary full big" disabled={busy || !restTo} onClick={save}>
          Enregistrer
        </button>
        <button type="button" className="ghost full" onClick={() => go({ name: 'fixCheck', checkId: knownCheck.id })}>
          J’ai mal tapé ce solde
        </button>
      </div>
    );

  return (
    <div className="stack">
      <ScreenHeader title="Ranger un écart" subtitle={`${place.name} · ${period}`} onBack={back} />
      <section className="card amber-card stack-xs">
        <strong className="figure xl">{money(Math.max(0, rest))} à retrouver</strong>
        <p>
          Ton appli affiche {money(knownCheck.amount || 0)}
          {knownCheck.computed_amount !== null && `, l’app attendait ${money(knownCheck.computed_amount)}`}.{' '}
          {missingOut ? 'Il manque sûrement une ou plusieurs sorties.' : 'Il y a sûrement une entrée pas notée.'}
        </p>
      </section>

      <section className="card stack-sm">
        <strong>Pas envie de chercher ?</strong>
        <span className="muted small">
          Après une pause, c’est normal de ne plus tout savoir. Repars du solde vérifié : une ligne « Remise à niveau »
          est notée, hors entrées et sorties du mois.
        </span>
        <button type="button" className="primary full" onClick={restart} disabled={busy}>
          Je repars de ce solde
        </button>
      </section>

      <section className="stack-sm">
        <h2>Ça te dit quelque chose ?</h2>
        {shown.length > 0 && (
          <p className="muted small">Tes sorties habituelles sur {place.name}. Touche pour les noter.</p>
        )}
        {shown.map((s) => (
          <button
            type="button"
            key={s.id}
            className={picked[s.id] ? 'option check on' : 'option check'}
            aria-pressed={!!picked[s.id]}
            onClick={() => setPicked((p) => ({ ...p, [s.id]: !p[s.id] }))}
          >
            <span className="box" aria-hidden="true">
              {picked[s.id] && <Check size={16} strokeWidth={3} />}
            </span>
            <span className="grow">
              <strong>{s.label}</strong>
              <span>{s.sub}</span>
            </span>
            <b>−{shortMoney(s.amount)}</b>
          </button>
        ))}
        {found.map((f, i) => (
          <div key={i} className="option on check">
            <span className="grow">
              <strong>{f.label}</strong>
              <span>Ajouté par toi{f.estimated ? ' · estimé' : ''}</span>
            </span>
            <b>
              {missingOut ? '−' : '+'}
              {shortMoney(f.amount)}
            </b>
            <button
              type="button"
              className="icon-btn small"
              aria-label={`Retirer ${f.label}`}
              onClick={() => setFound((x) => x.filter((_, j) => j !== i))}
            >
              <X size={16} />
            </button>
          </div>
        ))}
        {!form ? (
          <button type="button" className="outline full" onClick={() => setForm(true)}>
            <Plus size={18} aria-hidden="true" /> J’ai retrouvé autre chose
          </button>
        ) : (
          <div className="card stack-sm">
            <label className="field">
              <span>C’était quoi ?</span>
              <input
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                maxLength={120}
                placeholder={missingOut ? 'Cadeau pour maman' : 'Remboursement de Koffi'}
              />
            </label>
            <AmountInput label="Combien ?" value={amount} onChange={setAmount} />
            <label className="check-line">
              <input type="checkbox" checked={estimated} onChange={(e) => setEstimated(e.target.checked)} />
              Pas sûr du montant : c’est une estimation
            </label>
            <div className="two">
              <button type="button" className="ghost" onClick={() => setForm(false)}>
                Annuler
              </button>
              <button type="button" className="primary" onClick={addFound} disabled={!Number(amount)}>
                Ajouter
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="stack-sm">
        <h2>Ou une erreur de saisie ?</h2>
        {!typo ? (
          <button type="button" className="outline full" onClick={() => setTypo(true)}>
            <PencilLine size={18} aria-hidden="true" /> Une opération a été mal notée
          </button>
        ) : (
          <>
            <p className="muted small">
              Mauvais montant, opération en double ou sur le mauvais lieu ? Touche-la pour la corriger ou la supprimer :
              l’écart se recalcule tout seul. Celles qui collent le mieux à l’écart sont en haut.
            </p>
            <MovementList
              ledger={ledger}
              movements={gapCandidates(ledger, place.id, gap, previous?.checked_at || null).map((c) => c.m)}
              roomId={null}
              onOpen={(id) => go({ name: 'complete', id })}
              empty={`Aucune opération notée sur ${place.name} avant ce contrôle.`}
            />
          </>
        )}
        {start !== null && (
          <button type="button" className="outline full" onClick={() => go({ name: 'fixStart', placeId: place.id })}>
            <PencilLine size={18} aria-hidden="true" /> Mon solde de départ était faux
          </button>
        )}
        <button type="button" className="outline full" onClick={() => go({ name: 'fixCheck', checkId: knownCheck.id })}>
          <PencilLine size={18} aria-hidden="true" /> J’ai mal tapé le solde vérifié
        </button>
      </section>

      <section className="note-card row">
        <History size={20} aria-hidden="true" />
        <span>
          Le plus sûr : regarde l’historique dans ton appli {place.name}, {period}
        </span>
      </section>

      {rest < 0 && (
        <p className="form-error">Tu as retrouvé {money(-rest)} de plus que l’écart. Vérifie les montants cochés.</p>
      )}

      {rest > 0 && (
        <section className="card stack-sm">
          <h2>Et le reste ? {money(rest)}</h2>
          {state.afterEstimate ? (
            <p className="muted small">
              Ton solde de départ de {place.name} était estimé. Le reste corrige ce solde de départ, dans la room de ton
              choix : ce n’est ni une entrée ni une dépense du mois.
            </p>
          ) : (
            <p className="muted small">
              Si tu ne le retrouves pas, il devient{' '}
              {missingOut ? 'une dépense non identifiée' : 'une entrée non identifiée'} dans la room de ton choix. Rien
              n’oblige à tout retrouver.
            </p>
          )}
          <Chips label="Ranger le reste dans" value={restTo} onChange={setRestTo} options={roomOptions} />
        </section>
      )}

      <button
        type="button"
        className="primary full big"
        onClick={save}
        disabled={busy || rest < 0 || (rest > 0 && !restTo)}
      >
        {rest === 0 ? 'Tout est retrouvé, enregistrer' : 'Enregistrer'}
      </button>
    </div>
  );
}
