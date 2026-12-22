import PaymentsBoard from '@/components/payments/payments-board';

export const metadata = { title: 'Тўловлар' };

/** Бухгалтер киритади, директор кўради. Рухсатлар API да текширилади (lib/payments/access.ts). */
export default function TolovlarPage() {
  return <PaymentsBoard />;
}
