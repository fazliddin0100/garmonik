import { PaymentPlatform } from '.prisma/kassa-client';
import { prisma } from '@/lib/kassa/prisma';

export const DEFAULT_KASSA_PAYMENT_TYPES: {
  name: string;
  platform: PaymentPlatform;
  sortOrder: number;
}[] = [
  { name: 'Naqt pul', platform: PaymentPlatform.CASH, sortOrder: 1 },
  { name: 'Terminal (Humo)', platform: PaymentPlatform.HUMO, sortOrder: 2 },
  { name: 'Terminal (Visa)', platform: PaymentPlatform.VISA, sortOrder: 3 },
  { name: 'Terminal (UzCard)', platform: PaymentPlatform.UZCARD, sortOrder: 4 },
  { name: 'Click', platform: PaymentPlatform.CLICK, sortOrder: 5 },
  { name: 'Payme', platform: PaymentPlatform.PAYME, sortOrder: 6 },
];

/** Filial kassa bazasida standart to‘lov turlari bo‘lmasa yaratadi. */
export async function ensureKassaPaymentTypesAvailable(): Promise<void> {
  const existing = await prisma.paymentType.findMany({
    select: { platform: true },
  });
  const have = new Set(existing.map((row) => row.platform));
  const missing = DEFAULT_KASSA_PAYMENT_TYPES.filter(
    (type) => !have.has(type.platform),
  );
  if (missing.length === 0) return;

  await prisma.paymentType.createMany({ data: missing });
}
