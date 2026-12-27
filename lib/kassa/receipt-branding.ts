import { toNumber } from "./utils";

export const CLINIC_LOGO_PATH = "/garmonik-logo-user.png";

export const CLINIC_NAME_DEFAULT = "";

export const CLINIC_ADDRESS = "";

export function getClinicName(): string {
  const name = process.env.NEXT_PUBLIC_CLINIC_NAME || CLINIC_NAME_DEFAULT;
  return name.replace(/Garmonik/gi, "Gormonik");
}

/** Brauzerdagi faol filial nomi (BranchNameProvider o'rnatadi). Serverda ishlatilmaydi — so'rovlar aralashmasin. */
let runtimeBranchName: string | null = null;

export function setRuntimeBranchName(name: string): void {
  if (typeof window !== "undefined") runtimeBranchName = name.trim() || null;
}

let runtimeClinicAddress: string | null = null;

/** Faol filialning chek manzili (faqat brauzerda). Bo'sh satr — manzil ko'rsatilmaydi. */
export function setRuntimeClinicAddress(address: string): void {
  if (typeof window !== "undefined") runtimeClinicAddress = address.trim();
}

export function getBranchName(): string {
  if (typeof window !== "undefined" && runtimeBranchName) return runtimeBranchName;
  return (process.env.NEXT_PUBLIC_CLINIC_BRANCH || "").trim();
}

export function getClinicAddress(): string {
  if (typeof window !== "undefined" && runtimeClinicAddress !== null) return runtimeClinicAddress;
  return (process.env.NEXT_PUBLIC_CLINIC_ADDRESS || CLINIC_ADDRESS).trim();
}

export function getFullClinicTitle(): string {
  const clinic = getClinicName();
  const branch = getBranchName();
  if (!branch) return clinic;
  return `${clinic} (${branch})`;
}

export function getReceiptQrValue(invoice: {
  invoiceNumber: number;
  total: number | { toString(): string };
  createdAt: string;
  patientName?: string;
}) {
  return JSON.stringify({
    klinika: getClinicName(),
    filial: getBranchName() || undefined,
    manzil: getClinicAddress(),
    chek: invoice.invoiceNumber,
    summa: toNumber(invoice.total),
    sana: invoice.createdAt,
    bemor: invoice.patientName || "",
  });
}
