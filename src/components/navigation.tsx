'use client';

import {
  BookOpen,
  ChartNoAxesCombined,
  LayoutDashboard,
  Menu,
  ReceiptText,
  Settings,
  Target,
  Wallet,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { View } from '@/lib/types';
import { bottomNavViews, shortViewLabels, sidebarViews, viewLabels } from '@/lib/constants';
import { Brand } from './ui';

export const viewIcons: Record<View, LucideIcon> = {
  dashboard: LayoutDashboard,
  accounts: Wallet,
  transactions: ReceiptText,
  budgets: ChartNoAxesCombined,
  goals: Target,
  learn: BookOpen,
  profile: Settings,
};

type NavProps = { view: View; onNavigate: (v: View) => void };

export function Sidebar({ view, onNavigate, open, onClose }: NavProps & { open: boolean; onClose: () => void }) {
  return (
    <aside className={`sidebar ${open ? 'open' : ''}`}>
      <div className="side-top">
        <Brand />
        <button className="icon-btn close-menu" onClick={onClose}>
          <X size={20} />
        </button>
      </div>
      <nav className="side-nav">
        {sidebarViews.map((v) => {
          const Icon = viewIcons[v];
          return (
            <button key={v} className={`nav-item ${view === v ? 'active' : ''}`} onClick={() => onNavigate(v)}>
              <Icon size={18} />
              <span>{viewLabels[v]}</span>
            </button>
          );
        })}
      </nav>
      <div className="side-bottom">
        <button className={`nav-item ${view === 'profile' ? 'active' : ''}`} onClick={() => onNavigate('profile')}>
          <Settings size={18} /> Paramètres
        </button>
        <div className="side-tip">
          <span>✦</span>
          <strong>
            Petits pas,
            <br />
            grands changements.
          </strong>
        </div>
      </div>
    </aside>
  );
}

export function Topbar({
  demo,
  initial,
  onOpenMenu,
  onOpenProfile,
}: {
  demo: boolean;
  initial: string;
  onOpenMenu: () => void;
  onOpenProfile: () => void;
}) {
  return (
    <header className="topbar">
      <div className="top-left">
        <button className="icon-btn menu-btn" onClick={onOpenMenu}>
          <Menu size={22} />
        </button>
        <span className="top-motto">
          Gérez <b>•</b> Comprenez <b>•</b> Apprenez <b>•</b> Avancez
        </span>
      </div>
      <div className="top-actions">
        <span className="demo-badge">{demo ? 'Mode démo' : 'Espace privé'}</span>
        <button className="avatar" onClick={onOpenProfile}>
          {initial}
        </button>
      </div>
    </header>
  );
}

export function BottomNav({ view, onNavigate }: NavProps) {
  return (
    <nav className="bottom-nav">
      {bottomNavViews.map((v) => {
        const Icon = viewIcons[v];
        return (
          <button className={view === v ? 'active' : ''} key={v} onClick={() => onNavigate(v)}>
            <Icon size={19} />
            <span>{shortViewLabels[v]}</span>
          </button>
        );
      })}
    </nav>
  );
}
