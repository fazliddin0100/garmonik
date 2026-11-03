import type { Metadata } from 'next';
import './landing.css';

export const metadata: Metadata = {
  title: 'Garmonik Klinika — ishonchli tibbiy yordam',
  description: 'Xususiy klinika: endokrinologiya, diagnostika, pediatriya va check-up paketlar. Onlayn qabulga yoziling.',
};

export default function LandingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="clinic-landing min-h-dvh">
      {children}
    </div>
  );
}
