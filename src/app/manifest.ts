import type { MetadataRoute } from 'next';

/**
 * Manifeste de l'app installée sur l'écran d'accueil. Sur iPhone, il faut une app installée
 * (et ce manifeste) pour recevoir des notifications.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'FinApp',
    short_name: 'FinApp',
    description: 'Tes lieux, tes rooms, ton libre : la clarté sur ton argent, en francs CFA.',
    lang: 'fr',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#F1F7F4',
    theme_color: '#F1F7F4',
    icons: [
      { src: '/icons/icon-192.png?v=2', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png?v=2', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-512.png?v=2', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
