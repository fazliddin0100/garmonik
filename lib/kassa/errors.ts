import { NextResponse } from "next/server";

/**
 * Foydalanuvchiga ko'rsatish mumkin bo'lgan (ataylab yozilgan) xato.
 * Faqat shu klassdagi xabarlar mijozga qaytariladi; boshqa barcha xatolar
 * (Prisma, tarmoq va h.k.) umumiy xabar bilan almashtiriladi.
 */
export class KassaUserError extends Error {
  readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "KassaUserError";
    this.status = status;
  }
}

/**
 * Karta/terminal orqali pul yechib olingan, lekin to'lov bazaga yozilmagan holat.
 * Xodim to'lovni qo'lda solishtirishi (reconcile) kerak.
 */
export class GatewayChargedNotSavedError extends KassaUserError {
  readonly gatewayReference: string;
  readonly transactionId?: string;

  constructor(params: { reference: string; transactionId?: string; amount: number }) {
    super(
      `DIQQAT: karta orqali ${params.amount.toLocaleString("uz-UZ")} so'm yechildi, ` +
        `lekin to'lov tizimga saqlanmadi. Qayta urinmang! Administratorga murojaat qiling ` +
        `(havola: ${params.reference}${params.transactionId ? `, tranzaksiya: ${params.transactionId}` : ""}).`,
      500
    );
    this.name = "GatewayChargedNotSavedError";
    this.gatewayReference = params.reference;
    this.transactionId = params.transactionId;
  }
}

export function isKassaUserError(e: unknown): e is KassaUserError {
  return e instanceof KassaUserError;
}

/**
 * Kutilmagan xatolarni logga yozib, mijozga faqat umumiy xabar qaytaradi.
 */
export function kassaErrorResponse(
  e: unknown,
  fallbackMessage: string,
  context: string,
  fallbackStatus = 500
) {
  if (e instanceof KassaUserError) {
    return NextResponse.json({ error: e.message }, { status: e.status });
  }
  console.error(`${context}:`, e);
  return NextResponse.json({ error: fallbackMessage }, { status: fallbackStatus });
}
