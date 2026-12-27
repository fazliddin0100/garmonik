"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { parseApiJson } from "@/lib/kassa/utils";
import {
  DEFAULT_RECEIPT_PAPER_WIDTH,
  type ReceiptPaperWidth,
} from "@/lib/kassa/receipt-paper-shared";

type SettingsPayload = {
  branchName?: string;
  address?: string;
  paperWidth: ReceiptPaperWidth | null;
  effectivePaperWidth: ReceiptPaperWidth;
  error?: string;
};

const OPTIONS: { value: ReceiptPaperWidth; title: string; desc: string }[] = [
  { value: 80, title: "80 mm", desc: "Standart (Xprinter XP-80, 40 belgi)" },
  { value: 58, title: "58 mm", desc: "Tor qog'oz (Xprinter XP-58, 32 belgi)" },
];

/** Joriy filial uchun chek qog'ozi kengligi — bazada saqlanadi (localStorage emas). */
export function ReceiptPaperSettingsCard() {
  const router = useRouter();
  const [data, setData] = useState<SettingsPayload | null>(null);
  const [address, setAddress] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    fetch("/api/kassa/admin/receipt-settings")
      .then((r) => parseApiJson<SettingsPayload>(r))
      .then((payload) => {
        setData(payload);
        setAddress(payload.address ?? "");
      })
      .catch((e) =>
        setMessage({ kind: "error", text: e instanceof Error ? e.message : "Sozlama yuklanmadi" }),
      );
  }, []);

  const effective = data?.effectivePaperWidth ?? DEFAULT_RECEIPT_PAPER_WIDTH;

  async function put(body: object, successText: string) {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/kassa/admin/receipt-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = await parseApiJson<SettingsPayload>(res);
      if (!res.ok) throw new Error(payload.error || "Saqlab bo'lmadi");
      setData((prev) => (prev ? { ...prev, ...payload } : payload));
      if (payload.address !== undefined) setAddress(payload.address);
      setMessage({ kind: "ok", text: successText });
      // Layout serverda qayta o'qisin — chek ko'rinishi va tugma yorlig'i yangilanadi
      router.refresh();
    } catch (e) {
      setMessage({ kind: "error", text: e instanceof Error ? e.message : "Saqlab bo'lmadi" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="border-violet-100">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Printer className="h-4 w-4 text-violet-600" />
          Chek qog'ozi
          {data?.branchName ? (
            <span className="text-sm font-normal text-muted-foreground">— {data.branchName}</span>
          ) : null}
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Shu filial kassasidagi termo printer qog'ozining kengligi. Chek shu o'lchamga moslab tuziladi.
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid gap-2 sm:grid-cols-2">
          {OPTIONS.map((opt) => {
            const active = effective === opt.value;
            return (
              <Button
                key={opt.value}
                type="button"
                variant={active ? "default" : "outline"}
                disabled={saving || !data}
                className="h-auto justify-start rounded-xl px-4 py-3 text-left"
                onClick={() => put({ paperWidth: opt.value }, `Chek qog'ozi ${opt.value} mm qilib saqlandi`)}
              >
                <span className="flex flex-col items-start">
                  <span className="font-semibold">{opt.title}</span>
                  <span className={`text-xs ${active ? "text-white/80" : "text-muted-foreground"}`}>
                    {opt.desc}
                  </span>
                </span>
              </Button>
            );
          })}
        </div>
        {data && data.paperWidth === null ? (
          <p className="text-xs text-muted-foreground">
            Hali tanlanmagan — standart {DEFAULT_RECEIPT_PAPER_WIDTH} mm ishlatilmoqda.
          </p>
        ) : null}
        <form
          className="space-y-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            void put({ address }, "Chekdagi manzil saqlandi");
          }}
        >
          <label htmlFor="receipt-address" className="text-sm font-medium">
            Chekdagi filial manzili
          </label>
          <div className="flex gap-2">
            <Input
              id="receipt-address"
              value={address}
              maxLength={200}
              disabled={saving || !data}
              placeholder="Masalan: Toshkent sh., ..."
              onChange={(e) => setAddress(e.target.value)}
            />
            <Button type="submit" disabled={saving || !data}>
              Saqlash
            </Button>
          </div>
        </form>
        {message ? (
          <p className={`text-sm ${message.kind === "ok" ? "text-emerald-700" : "text-rose-700"}`}>
            {message.text}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
