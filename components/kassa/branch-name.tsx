"use client";

import { createContext, useContext } from "react";
import { getBranchName, setRuntimeBranchName } from "@/lib/kassa/receipt-branding";

/* Faol filial nomi (sessiya bazasiga qarab serverda aniqlanadi) — kassa sahifalari uchun. */
const BranchNameContext = createContext<string | null>(null);

export function BranchNameProvider({ name, children }: { name: string; children: React.ReactNode }) {
  // Chek / PDF / hisobot kabi komponentdan tashqari chaqiruvlar uchun ham (faqat brauzerda).
  setRuntimeBranchName(name);
  return <BranchNameContext.Provider value={name}>{children}</BranchNameContext.Provider>;
}

export function useBranchName(): string {
  return useContext(BranchNameContext) ?? getBranchName();
}
