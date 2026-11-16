import type { Metadata, Viewport } from 'next';
// L'ordre des imports compte : chaque feuille peut surcharger les précédentes.
import './globals.css';
import '@/styles/components.css';
import '@/styles/screens.css';

export const metadata: Metadata = {
  title: 'FinApp — Je sais où est mon argent',
  description: 'Tes lieux, tes rooms, ton libre : la clarté sur ton argent, en francs CFA.',
  applicationName: 'FinApp',
  // Ajout à l'écran d'accueil de l'iPhone : vraie app plein écran, avec son icône.
  appleWebApp: { capable: true, title: 'FinApp', statusBarStyle: 'default' },
  icons: {
    icon: [{ url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180' }],
  },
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
