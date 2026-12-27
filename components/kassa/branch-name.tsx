"use client";

import { createContext, useContext } from "react";
import { getBranchName, getClinicAddress, setRuntimeBranchName, setRuntimeClinicAddress } from "@/lib/kassa/receipt-branding";

/* Faol filial nomi (sessiya bazasiga qarab serverda aniqlanadi) — kassa sahifalari uchun. */
const BranchNameContext = createContext<string | null>(null);
const ClinicAddressContext = createContext<string | null>(null);

export function BranchNameProvider({
  name,
  address,
  children,
}: {
  name: string;
  address: string;
  children: React.ReactNode;
}) {
  // Chek / PDF / hisobot kabi komponentdan tashqari chaqiruvlar uchun ham (faqat brauzerda).
  setRuntimeBranchName(name);
  setRuntimeClinicAddress(address);
  return (
    <BranchNameContext.Provider value={name}>
      <ClinicAddressContext.Provider value={address}>{children}</ClinicAddressContext.Provider>
    </BranchNameContext.Provider>
  );
}

export function useBranchName(): string {
  return useContext(BranchNameContext) ?? getBranchName();
}

export function useClinicAddress(): string {
  return useContext(ClinicAddressContext) ?? getClinicAddress();
}
