import { z } from 'zod';
import { PAYMENT_BRANCH_IDS, PAYMENT_MAX_AMOUNT, PAYMENT_METHODS } from './constants';

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Ko‘pi bilan ${max} belgi`)
    .nullish()
    .transform((v) => (v && v.length > 0 ? v : null));

/** Yangi tўлов (yoki to'liq tahrir). Bemor ismi/ташхиси bu yerda yo'q — qat'iy qoida. */
export const paymentCreateSchema = z.object({
  paidAt: z.iso.datetime({ offset: true, message: 'Vaqt ISO formatda bo‘lsin' }).optional(),
  amount: z
    .number({ message: 'Summa raqam bo‘lsin' })
    .int('Summa butun son bo‘lishi kerak')
    .positive('Summa 0 dan katta bo‘lsin')
    .max(PAYMENT_MAX_AMOUNT, 'Summa juda katta'),
  payee: z.string().trim().min(1, 'Kimga/qaerga kiritilsin').max(200),
  note: optionalText(300),
  category: z.string().trim().min(1, 'Tur tanlansin').max(100),
  method: z.enum(PAYMENT_METHODS, { message: 'Usul noto‘g‘ri' }),
  branchId: z.enum(PAYMENT_BRANCH_IDS as [string, ...string[]], { message: 'Filial noto‘g‘ri' }),
  receiptUrl: optionalText(1000),
  requestId: z.uuid({ message: 'Talabnoma ID noto‘g‘ri' }).nullish().transform((v) => v ?? null),
  approvedBy: optionalText(200),
});

export type PaymentCreateInput = z.infer<typeof paymentCreateSchema>;

/** Qisman tahrir — kamida bitta maydon bo'lishi shart. */
export const paymentPatchSchema = paymentCreateSchema
  .partial()
  .refine((v) => Object.keys(v).length > 0, { message: 'Hech qanday o‘zgarish yo‘q' });

export type PaymentPatchInput = z.infer<typeof paymentPatchSchema>;

export const dayCloseSchema = z.object({
  date: z.iso.date({ message: 'Sana YYYY-MM-DD bo‘lsin' }),
  branchId: z.enum(PAYMENT_BRANCH_IDS as [string, ...string[]], { message: 'Filial noto‘g‘ri' }),
});

export const categoryCreateSchema = z.object({
  name: z.string().trim().min(1, 'Nomi kiritilsin').max(100),
  sortOrder: z.number().int().min(0).max(10_000).optional(),
});

export const categoryPatchSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    sortOrder: z.number().int().min(0).max(10_000).optional(),
    active: z.boolean().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: 'Hech qanday o‘zgarish yo‘q' });
