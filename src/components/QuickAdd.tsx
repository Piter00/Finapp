'use client';

import { useState } from 'react';
import { Check } from 'lucide-react';
import { money } from '@/lib/format';
import { blankMovement } from '@/lib/movements';
import { lastUsed, missingFields } from '@/lib/treasury';
import { choiceReady, DebtNature, saveDebtOperation, type DebtChoice } from './DebtNature';
import { Keypad, Segmented } from './ui';
import type { ViewProps } from './views/types';

type Props = ViewProps & {
  roomId?: string;
  onClose: () => void;
  onComplete: (movementId: string) => void;
  onTransfer: (roomId?: string) => void;
};

type Kind = 'expense' | 'income' | 'transfer';

const articles: Record<string, string> = { lieu: 'le lieu', room: 'la room', catégorie: 'la catégorie' };

/** Saisie rapide (le +) : le montant suffit, le reste part dans « à compléter ». */
export function QuickAdd({ app, data, ledger, run, roomId, onClose, onComplete, onTransfer }: Props) {
  const last = lastUsed(ledger);
  const [kind, setKind] = useState<Kind>('expense');
  const [amount, setAmount] = useState('');
  const [placeId, setPlaceId] = useState<string | null>(last.placeId);
  const [room, setRoom] = useState<string | null>(roomId || last.roomId);
  const [picker, setPicker] = useState<'place' | 'room' | null>(null);
  const [choice, setChoice] = useState<DebtChoice>({ nature: 'plain', debtId: null, who: '' });
  const [saved, setSaved] = useState<{
    id: string;
    missing: string[];
    amount: number;
    kind: Kind;
    /** Opération liée à une dette : phrase de confirmation. */
    debt?: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const placeName = placeId ? ledger.placeById.get(placeId)?.place.name : null;
  const roomName = room ? ledger.roomById.get(room)?.name : null;

  const save = async () => {
    const value = Number(amount);
    if (!value || kind === 'transfer') return;
    setBusy(true);
    if (choice.nature !== 'plain') {
      let sentence = '';
      const ok = await run(async () => {
        const debt = await saveDebtOperation(app, data, { choice, amount: value, placeId, roomId: room });
        sentence = debtSentence(choice.nature, debt.name);
      });
      setBusy(false);
      if (ok) setSaved({ id: '', amount: value, kind, missing: [], debt: sentence });
      return;
    }
    const movement = blankMovement(kind, { source: 'quick' });
    const entries = [{ place_id: placeId, room_id: room, amount: kind === 'income' ? value : -value }];
    const ok = await run(() => app.saveMovements([{ ...movement, entries }]));
    setBusy(false);
    if (ok)
      setSaved({
        id: movement.id,
        amount: value,
        kind,
        missing: missingFields(movement, entries),
      });
  };

  const again = () => {
    setSaved(null);
    setAmount('');
    setChoice({ nature: 'plain', debtId: null, who: '' });
  };

  const debtOp = choice.nature !== 'plain';
  const ready = !!Number(amount) && choiceReady(choice) && (!debtOp || !!placeId);

  return (
    <div className="sheet-backdrop" role="dialog" aria-modal="true" aria-label="Noter une opération">
      <button type="button" className="sheet-dismiss" aria-label="Fermer la saisie" onClick={onClose} />
      <div className="sheet">
        <span className="sheet-handle" aria-hidden="true" />
        {!saved ? (
          <>
            <Segmented
              label="Type d’opération"
              value={kind}
              onChange={(k) => {
                if (k === 'transfer') return onTransfer(room || undefined);
                setKind(k);
                setChoice({ nature: 'plain', debtId: null, who: '' });
              }}
              options={[
                { value: 'expense', label: 'Sortie' },
                { value: 'income', label: 'Entrée' },
                { value: 'transfer', label: 'Transfert' },
              ]}
            />
            <div className="amount-display">
              <span>Montant</span>
              <strong className={kind === 'income' ? 'in' : ''}>{money(Number(amount) || 0)}</strong>
            </div>
            <div className="chips center">
              <button
                type="button"
                className="chip soft"
                onClick={() => setPicker(picker === 'place' ? null : 'place')}
              >
                {placeName || 'Lieu plus tard'}
              </button>
              <button type="button" className="chip soft" onClick={() => setPicker(picker === 'room' ? null : 'room')}>
                {roomName || 'Room plus tard'}
              </button>
              {!debtOp && <span className="chip dashed">Catégorie plus tard</span>}
            </div>
            {kind !== 'transfer' && (
              <div className="quick-nature">
                <DebtNature data={data} kind={kind} choice={choice} onChange={setChoice} />
                {debtOp && !placeId && <small className="form-error">Choisis le lieu de l’argent.</small>}
              </div>
            )}
            {picker === 'place' && (
              <div className="chips center" role="group" aria-label="Lieu">
                {ledger.places.map((p) => (
                  <button
                    type="button"
                    key={p.place.id}
                    className={p.place.id === placeId ? 'chip on' : 'chip'}
                    onClick={() => {
                      setPlaceId(p.place.id);
                      setPicker(null);
                    }}
                  >
                    {p.place.name}
                  </button>
                ))}
                <button
                  type="button"
                  className={!placeId ? 'chip on' : 'chip'}
                  onClick={() => {
                    setPlaceId(null);
                    setPicker(null);
                  }}
                >
                  Plus tard
                </button>
              </div>
            )}
            {picker === 'room' && (
              <div className="chips center" role="group" aria-label="Room">
                {ledger.rooms.map((r) => (
                  <button
                    type="button"
                    key={r.id}
                    className={r.id === room ? 'chip on' : 'chip'}
                    onClick={() => {
                      setRoom(r.id);
                      setPicker(null);
                    }}
                  >
                    {r.name}
                  </button>
                ))}
                <button
                  type="button"
                  className={!room ? 'chip on' : 'chip'}
                  onClick={() => {
                    setRoom(null);
                    setPicker(null);
                  }}
                >
                  Plus tard
                </button>
              </div>
            )}
            <Keypad value={amount} onChange={setAmount} />
            <button type="button" className="primary full big" onClick={save} disabled={busy || !ready}>
              {busy ? 'Un instant…' : 'Enregistrer'}
            </button>
            <p className="fine center">Le montant suffit. Tu complèteras le reste plus tard.</p>
          </>
        ) : (
          <div className="saved">
            <span className="big-icon">
              <Check size={34} strokeWidth={2.4} aria-hidden="true" />
            </span>
            <h2>Noté : {money(saved.amount)}</h2>
            {saved.debt ? (
              <p className="muted">{saved.debt}</p>
            ) : (
              <p className="muted">
                {[saved.kind === 'income' ? 'Entrée' : 'Sortie', placeName, roomName].filter(Boolean).join(' · ')}.{' '}
                {saved.missing.length
                  ? `Il manque ${saved.missing.map((f) => articles[f] || f).join(', ')} : l’opération est rangée dans « ${saved.missing.includes('room') ? 'à clarifier' : 'à compléter'} ».`
                  : 'Rien ne manque.'}
              </p>
            )}
            <div className="two">
              {!saved.debt && (
                <button type="button" className="outline" onClick={() => onComplete(saved.id)}>
                  Compléter
                </button>
              )}
              <button type="button" className="primary" onClick={again}>
                Noter une autre
              </button>
            </div>
            <button type="button" className="ghost" onClick={onClose}>
              Fermer
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/** Confirmation après une opération liée à une dette. */
function debtSentence(nature: DebtChoice['nature'], name: string) {
  if (nature === 'repay') return `Remboursement à ${name} noté. Le reste de ta dette a baissé.`;
  if (nature === 'lend') return `Prêt à ${name} noté. Tu le retrouves dans « On me doit ».`;
  if (nature === 'borrow') return `Emprunt à ${name} noté. Tu le retrouves dans « Je dois ».`;
  return `Remboursement de ${name} noté. Ce qu’on te doit a baissé.`;
}
