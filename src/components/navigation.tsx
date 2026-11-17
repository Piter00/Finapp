'use client';

import { BookOpen, CalendarDays, House, Plus, WalletCards } from 'lucide-react';
import type { Screen } from './views/types';

type Props = { current: Screen['name']; onNavigate: (screen: Screen) => void; onAdd: () => void; addLabel: string };

const tabs = [
  {
    screen: { name: 'home' } as Screen,
    label: 'Home',
    icon: House,
    match: ['home', 'room', 'floor', 'clarify', 'profile'],
  },
  { screen: { name: 'places' } as Screen, label: 'Lieux', icon: WalletCards, match: ['places'] },
  null,
  { screen: { name: 'soon' } as Screen, label: 'Échéances', icon: CalendarDays, match: ['soon'] },
  { screen: { name: 'learn' } as Screen, label: 'Apprendre', icon: BookOpen, match: ['learn'] },
];

/** Barre du bas : Home, Lieux, + (saisie rapide), Échéances, Apprendre. */
export function BottomNav({ current, onNavigate, onAdd, addLabel }: Props) {
  return (
    <nav className="bottom-nav" aria-label="Navigation principale">
      {tabs.map((tab) =>
        tab ? (
          <button
            type="button"
            key={tab.label}
            className={tab.match.includes(current) ? 'on' : ''}
            aria-current={tab.match.includes(current) ? 'page' : undefined}
            onClick={() => onNavigate(tab.screen)}
          >
            <tab.icon size={24} strokeWidth={tab.match.includes(current) ? 2.3 : 2} aria-hidden="true" />
            {tab.label}
          </button>
        ) : (
          <div key="add" className="add-slot">
            <button type="button" className="add-btn" onClick={onAdd} aria-label={addLabel}>
              <Plus size={28} strokeWidth={2.6} aria-hidden="true" />
            </button>
          </div>
        ),
      )}
    </nav>
  );
}
