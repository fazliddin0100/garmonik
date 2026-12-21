"use client";

import { createContext, useContext } from "react";
import {
  DEFAULT_RECEIPT_PAPER_WIDTH,
  type ReceiptPaperWidth,
} from "@/lib/kassa/receipt-paper-shared";

/* Joriy filialning chek qog'ozi kengligi (58 / 80 mm) — serverda bazadan aniqlanadi, layout orqali keladi. */
const ReceiptPaperContext = createContext<ReceiptPaperWidth>(DEFAULT_RECEIPT_PAPER_WIDTH);

export function ReceiptPaperProvider({
  width,
  children,
}: {
  width: ReceiptPaperWidth;
  children: React.ReactNode;
}) {
  return <ReceiptPaperContext.Provider value={width}>{children}</ReceiptPaperContext.Provider>;
}

export function useReceiptPaperWidth(): ReceiptPaperWidth {
  return useContext(ReceiptPaperContext);
}
