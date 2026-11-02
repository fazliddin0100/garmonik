import type { Metadata } from 'next';
import { Inter, Nunito } from 'next/font/google';
import './landing.css';

const nunito = Nunito({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-landing-display',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-landing-body',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Garmonik Klinika — Yorqin va ishonchli tibbiy yordam',
  description: 'Xususiy klinika: endokrinologiya, diagnostika, pediatriya va check-up paketlar. Onlayn qabulga yoziling.',
};

export default function LandingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`clinic-landing ${nunito.variable} ${inter.variable} min-h-dvh`}>
      {children}
    </div>
  );
}
