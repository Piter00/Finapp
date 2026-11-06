import type { Metadata } from 'next';
// L'ordre des imports compte : chaque feuille peut surcharger les précédentes.
import './globals.css';
import '@/styles/layout.css';
import '@/styles/dashboard.css';
import '@/styles/pages.css';
import '@/styles/forms.css';
import '@/styles/auth.css';
import '@/styles/responsive.css';

export const metadata: Metadata = {
  title: 'FinApp — Votre argent, une vie plus libre',
  description: 'Gérez, comprenez et faites progresser vos finances personnelles.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
