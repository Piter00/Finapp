'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { money } from '@/lib/format';
import { loanMovements, openRoomLoans, type RoomLoan } from '@/lib/roomLoans';
import { ScreenHeader } from '../ui';
import { MovementList } from './MovementList';
import type { Screen, ViewProps } from './types';

const PAGE = 30;

/** Ouvre le transfert entre rooms déjà rempli pour rembourser un prêt. */
export const repayScreen = (l: RoomLoan): Screen => ({
  name: 'transfer',
  mode: 'rooms',
  roomId: l.borrower,
  to: l.lender,
  kind: 'room_repayment',
  amount: l.amount,
});

/** Une ligne « A doit X à B », avec le bouton Rembourser. */
export function LoanLine({ ledger, loan, go }: Pick<ViewProps, 'ledger' | 'go'> & { loan: RoomLoan }) {
  const name = (id: string) => ledger.roomById.get(id)?.name || '?';
  return (
    <div className="loan-line">
      <span className="grow">
        <span>
          <b>{name(loan.borrower)}</b> doit <b className="neg">{money(loan.amount)}</b> à <b>{name(loan.lender)}</b>
        </span>
      </span>
      <button type="button" className="outline small" onClick={() => go(repayScreen(loan))}>
        Rembourser
      </button>
    </div>
  );
}

/** Prêts entre rooms : ce qui reste à rembourser, puis l'historique complet des prêts et remboursements. */
export function RoomLoans({ ledger, go, back }: ViewProps) {
  const open = openRoomLoans(ledger);
  const history = loanMovements(ledger);
  const [shown, setShown] = useState(PAGE);

  return (
    <div className="stack">
      <ScreenHeader title="Prêts entre rooms" onBack={back} />

      <section className="card stack-sm">
        <span className="label">À rembourser</span>
        {open.length ? (
          open.map((l) => <LoanLine key={`${l.borrower}-${l.lender}`} ledger={ledger} loan={l} go={go} />)
        ) : (
          <p className="muted small">Aucun prêt en cours entre tes rooms.</p>
        )}
        <small className="muted">
          Ces prêts restent dans ta maison : ils ne changent pas ton total. La room qui a emprunté affiche ce qu’elle
          doit en moins dans son solde.
        </small>
      </section>

      {ledger.rooms.length > 1 && (
        <button
          type="button"
          className="outline full"
          onClick={() => go({ name: 'transfer', mode: 'rooms', kind: 'room_loan' })}
        >
          <Plus size={18} aria-hidden="true" /> Noter un prêt entre rooms
        </button>
      )}

      <h2>Historique</h2>
      <MovementList
        ledger={ledger}
        movements={history.slice(0, shown)}
        roomId={null}
        onOpen={(id) => go({ name: 'complete', id })}
        empty="Aucun prêt ni remboursement pour l’instant."
      />
      {history.length > shown && (
        <button type="button" className="outline full" onClick={() => setShown(shown + PAGE)}>
          Voir {Math.min(PAGE, history.length - shown)} de plus
        </button>
      )}
    </div>
  );
}
