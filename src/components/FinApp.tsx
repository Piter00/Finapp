'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFinApp } from '@/hooks/useFinApp';
import { frenchError } from '@/lib/errors';
import { buildLedger } from '@/lib/treasury';
import { AuthScreen, NewPassword } from './AuthScreen';
import { FirstSteps } from './FirstSteps';
import { BottomNav } from './navigation';
import { QuickAdd } from './QuickAdd';
import { Toast } from './ui';
import { Clarify } from './views/Clarify';
import { Complete } from './views/Complete';
import { FloorView } from './views/Floor';
import { DebtEdit } from './views/DebtEdit';
import { Debts } from './views/Debts';
import { FixCheck, FixStart } from './views/FixBalance';
import { Home } from './views/Home';
import { Learn } from './views/Learn';
import { NewPlace } from './views/NewPlace';
import { NewRoom } from './views/NewRoom';
import { Operations } from './views/Operations';
import { Places } from './views/Places';
import { Profile } from './views/Profile';
import { RoomLoans } from './views/RoomLoans';
import { RoomView } from './views/Room';
import { SortGap } from './views/SortGap';
import { Soon } from './views/Soon';
import { Transfer } from './views/Transfer';
import { tabScreens, type Screen, type ViewProps } from './views/types';
import { VerifyBalance } from './views/VerifyBalance';
import { ObjectiveEdit } from './views/ObjectiveEdit';
import { Objectives } from './views/Objectives';
import { ScheduleEdit } from './views/ScheduleEdit';

export default function FinApp() {
  const app = useFinApp();
  const { authReady, data, notice, flash, recovery } = app;
  const [stack, setStack] = useState<Screen[]>([{ name: 'home' }]);
  const [quick, setQuick] = useState<{ roomId?: string } | null>(null);
  const ledger = useMemo(() => (data ? buildLedger(data) : null), [data]);
  const screen = stack.at(-1)!;

  // Le bouton retour du téléphone revient à l'écran précédent.
  useEffect(() => {
    const onPop = () => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const go = useCallback((next: Screen) => {
    const tab = ['home', 'places', 'soon', 'learn'].includes(next.name);
    window.history.pushState(null, '');
    setStack((s) => (tab ? [{ name: 'home' }, ...(next.name === 'home' ? [] : [next])] : [...s, next]));
    window.scrollTo({ top: 0 });
  }, []);
  const back = useCallback(() => {
    if (stack.length > 1) window.history.back();
  }, [stack.length]);
  const replace = useCallback((next: Screen) => setStack((s) => [...s.slice(0, -1), next]), []);

  // Un seul enregistrement à la fois : deux touchers rapides sur « Enregistrer » partent avant que le
  // bouton ne soit désactivé au rendu suivant, et créaient l'opération en double.
  const saving = useRef(false);
  const run = async (action: () => Promise<unknown>, success?: string) => {
    if (saving.current) return false;
    saving.current = true;
    try {
      await action();
      if (success) flash(success);
      return true;
    } catch (err) {
      flash(frenchError(err));
      return false;
    } finally {
      saving.current = false;
    }
  };

  if (!authReady) return <div className="loading">FinApp prépare ta maison…</div>;

  if (recovery)
    return (
      <div className="auth-page">
        <NewPassword onSubmit={app.updatePassword} onDone={() => flash('Mot de passe changé. Bienvenue !')} />
        <Toast message={notice} />
      </div>
    );

  if (app.offline && !app.user && !app.demo)
    return (
      <div className="auth-page">
        <div className="auth-card">
          <h2>Pas de connexion</h2>
          <p className="muted">
            Tu es toujours connecté, mais FinApp n’arrive pas à joindre le serveur. Vérifie ton réseau puis réessaie.
          </p>
          <button type="button" className="primary full big" onClick={app.retrySession}>
            Réessayer
          </button>
          <button type="button" className="ghost full" onClick={app.signout}>
            Me déconnecter
          </button>
        </div>
        <Toast message={notice} />
      </div>
    );

  if (app.user && !app.demo && !data)
    return (
      <div className="auth-page">
        {app.loadError ? (
          <div className="auth-card">
            <h2>On n’a pas pu charger ta maison</h2>
            <p className="muted">{app.loadError}</p>
            <button type="button" className="primary full big" onClick={app.reload}>
              Réessayer
            </button>
            <button type="button" className="ghost full" onClick={app.signout}>
              Me déconnecter
            </button>
          </div>
        ) : (
          <div className="loading">FinApp prépare ta maison…</div>
        )}
        <Toast message={notice} />
      </div>
    );

  if (!data || !ledger)
    return (
      <div className="auth-page">
        <AuthScreen app={app} />
        <Toast message={notice} />
      </div>
    );

  if (!data.profile.onboarding_complete)
    return (
      <div className="app-frame">
        <FirstSteps app={app} data={data} />
        <Toast message={notice} />
      </div>
    );

  const props: ViewProps = {
    app,
    data,
    ledger,
    go,
    back,
    replace,
    openQuick: (roomId) => setQuick({ roomId }),
    run,
  };
  const room = screen.name === 'room' ? ledger.roomById.get(screen.id) : null;
  const withNav = tabScreens.includes(screen.name);

  return (
    <div className={withNav ? 'app-frame with-nav' : 'app-frame'}>
      <main className="screen" key={stack.length + screen.name}>
        {screen.name === 'home' && <Home {...props} />}
        {screen.name === 'places' && <Places {...props} />}
        {screen.name === 'clarify' && <Clarify {...props} />}
        {screen.name === 'room' && <RoomView {...props} id={screen.id} />}
        {screen.name === 'floor' && <FloorView {...props} id={screen.id} />}
        {screen.name === 'complete' && <Complete {...props} id={screen.id} />}
        {screen.name === 'transfer' && <Transfer {...props} {...screen} />}
        {screen.name === 'verify' && <VerifyBalance {...props} placeId={screen.placeId} />}
        {screen.name === 'gap' && <SortGap {...props} placeId={screen.placeId} />}
        {screen.name === 'fixStart' && <FixStart {...props} placeId={screen.placeId} />}
        {screen.name === 'fixCheck' && <FixCheck {...props} checkId={screen.checkId} />}
        {screen.name === 'newRoom' && <NewRoom {...props} floorId={screen.floorId} editId={screen.editId} />}
        {screen.name === 'newPlace' && <NewPlace {...props} editId={screen.editId} />}
        {screen.name === 'operations' && <Operations {...props} roomId={screen.roomId} placeId={screen.placeId} />}
        {screen.name === 'roomLoans' && <RoomLoans {...props} />}
        {screen.name === 'learn' && <Learn />}
        {screen.name === 'soon' && <Soon {...props} roomId={screen.roomId} />}
        {screen.name === 'profile' && <Profile {...props} />}
        {screen.name === 'objectives' && <Objectives {...props} />}
        {screen.name === 'objective' && <ObjectiveEdit {...props} editId={screen.editId} />}
        {screen.name === 'debts' && <Debts {...props} direction={screen.direction} />}
        {screen.name === 'debt' && <DebtEdit {...props} editId={screen.editId} direction={screen.direction} />}
        {screen.name === 'schedule' && <ScheduleEdit {...props} editId={screen.editId} roomId={screen.roomId} />}
      </main>
      {withNav && (
        <BottomNav
          current={screen.name}
          onNavigate={go}
          onAdd={() => setQuick({ roomId: room?.id })}
          addLabel={room ? `Noter une opération dans ${room.name}` : 'Noter une opération'}
        />
      )}
      {quick && (
        <QuickAdd
          {...props}
          roomId={quick.roomId}
          onClose={() => setQuick(null)}
          onComplete={(id) => {
            setQuick(null);
            go({ name: 'complete', id });
          }}
          onTransfer={(roomId) => {
            setQuick(null);
            go({ name: 'transfer', mode: 'places', roomId });
          }}
        />
      )}
      <Toast message={notice} />
    </div>
  );
}
