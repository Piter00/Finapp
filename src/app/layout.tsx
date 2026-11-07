import type { Metadata, Viewport } from 'next';
// L'ordre des imports compte : chaque feuille peut surcharger les précédentes.
import './globals.css';
import '@/styles/components.css';
import '@/styles/screens.css';

export const metadata: Metadata = {
  title: 'FinApp — Je sais où est mon argent',
  description: 'Tes lieux, tes rooms, ton libre : la clarté sur ton argent, en francs CFA.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#F1F7F4',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
