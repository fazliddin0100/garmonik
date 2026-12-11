'use client';

import ChiefDailyReports from '@/components/daily-reports/ChiefDailyReports';
import { useChiefRole } from '@/hooks/useChiefRole';

/** «Kunlik hisobotlar» faqat bosh shifokorga ko‘rinadi. Boshqalarga hech narsa chizilmaydi. */
export default function ChiefOnlyDailyReports() {
  const chief = useChiefRole(true);
  if (!chief) return null;
  return <ChiefDailyReports />;
}
