import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'FinApp — Votre argent, une vie plus libre', description: 'Gérez, comprenez et faites progresser vos finances personnelles.' };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="fr"><body>{children}</body></html>; }
