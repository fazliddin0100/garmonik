"use client";

import { useEffect, useState } from "react";
import { createBrandedQrDataUrl } from "@/lib/kassa/receipt-qr";

export function ReceiptQrCode({
  value,
  label,
  compact = false,
}: {
  value: string;
  label: string;
  /** 58 mm chek uchun kichikroq QR */
  compact?: boolean;
}) {
  const [imageSrc, setImageSrc] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    createBrandedQrDataUrl(value, { label }).then((src) => {
      if (active) setImageSrc(src);
    });
    return () => {
      active = false;
    };
  }, [value, label]);

  if (!imageSrc) {
    return (
      <div
        className={`mx-auto animate-pulse rounded-md border bg-slate-100 ${compact ? "h-36 w-36" : "h-56 w-56"}`}
      />
    );
  }

  return (
    <div className="flex justify-center pt-1">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imageSrc}
        alt={`QR kod ${label}`}
        className={`h-auto max-w-full object-contain ${compact ? "w-[38mm]" : "w-[56mm]"}`}
      />
    </div>
  );
}
