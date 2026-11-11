import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Bosh shifokor paneli',
  description: 'Barcha filiallar bo‘yicha kassa, bemorlar, navbat va statsionar — bir joyda.',
};

export default function ChiefLayout({ children }: { children: ReactNode }) {
  return children;
}
