import SessionAlivePoller from '@/components/auth/SessionAlivePoller';
import GarmonikChatRoot from '@/components/assistant/GarmonikChatRoot';
import ChiefBar from '@/components/chief/ChiefBar';
import BrowserStorageImporter from '@/components/storage/BrowserStorageImporter';
import { Toaster } from '@/components/ui/sonner';
import type { Metadata } from 'next';
import './globals.css';

/**
 * `icons` va boshqa keng metadata Next ichidagi yashirin `<div>`larni ko‘paytiradi —
 * tarjima kengaytmalari (translate-tooltip-mtz va h.k.) ularga yopishib hydration xatosiga olib keladi.
 * Favicon: `public/favicon.ico` yoki `app/icon.png` ishlatiladi.
 */
export const metadata: Metadata = {
  title: 'Klinika',
  description: 'Klinika boshqaruv tizimi',
  icons: { icon: '/garmonik-logo-user.png' },
  other: {
    google: 'notranslate',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="uz"
      translate="no"
      className="notranslate h-full antialiased"
      suppressHydrationWarning>
      <head>
        <meta name="google" content="notranslate" />
      </head>
      <body
        translate="no"
        className="notranslate min-h-full flex w-full min-w-0 flex-col font-sans"
        suppressHydrationWarning>
        <SessionAlivePoller />
        <BrowserStorageImporter />
        <ChiefBar />
        {children}
        <GarmonikChatRoot />
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}
