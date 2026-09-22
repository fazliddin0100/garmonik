import { formatMoney, toNumber } from "./utils";

export type PaidByMethod = {
  method: string;
  amount: number;
};

export function summarizePaidByMethod(
  invoices: Array<{
    payments: Array<{
      amount: { toString(): string };
      paymentType: { name: string };
    }>;
  }>,
): PaidByMethod[] {
  const map = new Map<string, number>();

  for (const invoice of invoices) {
    for (const payment of invoice.payments) {
      const amount = toNumber(payment.amount);
      if (amount <= 0) continue;
      const method = payment.paymentType.name;
      map.set(method, (map.get(method) ?? 0) + amount);
    }
  }

  return Array.from(map.entries())
    .map(([method, amount]) => ({ method, amount }))
    .sort((a, b) => b.amount - a.amount);
}

export function formatPaidByMethodLabel(methods: PaidByMethod[]) {
  if (methods.length === 0) return "—";
  return methods.map((m) => `${m.method}: ${formatMoney(m.amount)}`).join(" · ");
}
