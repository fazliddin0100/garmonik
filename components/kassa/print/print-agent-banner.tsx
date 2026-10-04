"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Printer } from "lucide-react";
import { checkPrintAgentStatus } from "@/lib/kassa/print-receipt-client";

export function PrintAgentBanner({
  hideWhenOnline = true,
}: {
  hideWhenOnline?: boolean;
}) {
  const [status, setStatus] = useState<Awaited<
    ReturnType<typeof checkPrintAgentStatus>
  > | null>(null);

  useEffect(() => {
    let cancelled = false;

    const refresh = async () => {
      const nextStatus = await checkPrintAgentStatus();
      if (!cancelled) {
        setStatus(nextStatus);
      }
    };

    void refresh();
    const timer = setInterval(() => {
      void refresh();
    }, 15000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  if (status === null) return null;

  const online = status.online;
  const printerReady = status.printerReady;
  const showReady =
    online && printerReady !== false && hideWhenOnline && !status.warning;

  if (showReady) return null;

  if (online && printerReady !== false && !status.warning) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
        <CheckCircle2 className="h-4 w-4 shrink-0" />
        <span>
          Printer tayyor
          {status.printerName ? `: ${status.printerName}` : ""}. Chek chop etish ishlaydi.
        </span>
      </div>
    );
  }

  if (online && (printerReady === false || status.warning)) {
    return (
      <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
        <div className="flex items-start gap-2">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div className="space-y-1">
            <p className="font-semibold">
              Agent ishlayapti, lekin printer tayyor emas
              {status.printerName ? `: ${status.printerName}` : ""}
              {status.printerStatus ? ` (${status.printerStatus})` : ""}
            </p>
            <p className="text-xs leading-relaxed text-amber-900">
              {status.warning ||
                "Windows da navbatni tozalang, USB/qog'ozni tekshiring, Print test page sinab ko'ring."}
            </p>
            <p className="text-xs text-amber-800">
              <code className="rounded bg-amber-100 px-1">print-agent/config.txt</code> →{" "}
              <code className="rounded bg-amber-100 px-1">PRINTER_NAME=Xprinter XP-80</code>
            </p>
          </div>
        </div>
      </div>
    );
  }

  const isHttps =
    typeof window !== "undefined" && window.location.protocol === "https:";

  if (isHttps) {
    return (
      <div className="rounded-xl border border-blue-300 bg-blue-50 px-4 py-3 text-sm text-blue-950">
        <div className="flex items-start gap-2">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
          <div className="space-y-1.5">
            <p className="font-semibold text-blue-900">
              HTTPS cheklovi: Mahalliy printerga 1 marta ruxsat berish kerak
            </p>
            <p className="text-xs leading-relaxed text-blue-800">
              Brauzer (Chrome / Edge) xavfsizlik maqsadida HTTPS saytdan mahalliy printer agentiga (<code className="rounded bg-blue-100 px-1">127.0.0.1</code>) ulanishni to&apos;xtatib turibdi. Ruxsat berish juda oson:
            </p>
            <ol className="list-decimal pl-4 text-xs space-y-1 text-blue-900">
              <li>Brauzerning manzil qatori (URL) chap tomonidagi <strong>qulf / sozlamalar</strong> belgisini bosing.</li>
              <li><strong>&quot;Sayt sozlamalari&quot;</strong> (Настройки сайтов / Site settings) bandiga kiring.</li>
              <li><strong>&quot;Xavfli bo&apos;lmagan kontent&quot;</strong> (Небезопасный контент / Insecure content) qatorini <strong>&quot;Ruxsat berish&quot;</strong> (Разрешить / Allow) ga o&apos;zgartiring.</li>
              <li>Bu sahifaga qaytib <kbd className="rounded bg-blue-200 px-1">F5</kbd> bosing.</li>
            </ol>
            <p className="text-xs text-blue-700 pt-1">
              <em>Eslatma: Agar shoshilinch bo&apos;lsa, pastdagi &quot;Brauzer orqali chop etish&quot; tugmasi bilan chekni hoziroq chiqarishingiz mumkin.</em>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <div className="space-y-1">
          <p className="font-semibold">Chek chop etish agenti ishlamayapti</p>
          <p className="text-xs leading-relaxed text-amber-900">
            Printer ulangan <strong>shu kompyuterda</strong> bir marta{" "}
            <code className="rounded bg-amber-100 px-1">print-agent/install-autostart.bat</code>{" "}
            ni ishga tushiring — keyin kompyuter yoqilganda agent avtomatik fon
            rejimida ishlaydi.
          </p>
          <p className="flex items-center gap-1 text-xs text-amber-800">
            <Printer className="h-3.5 w-3.5" />
            Tekshirish: <code className="rounded bg-amber-100 px-1">status-agent.bat</code> yoki{" "}
            <code className="rounded bg-amber-100 px-1">test-print.bat</code>
          </p>
        </div>
      </div>
    </div>
  );
}
