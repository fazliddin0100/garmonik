import type { PaymentPlatform } from ".prisma/kassa-client";
import { assertGatewayTargetSafe, GatewayTargetError } from "./gateway-host";

export const GATEWAY_PLATFORMS: PaymentPlatform[] = [
  "HUMO",
  "VISA",
  "UZCARD",
  "TERMINAL",
  "CLICK",
  "PAYME",
  "CUSTOM",
];

export function requiresPaymentGateway(platform: PaymentPlatform): boolean {
  return platform !== "CASH";
}

export function isGatewayConfigured(type: {
  platform: PaymentPlatform;
  gatewayHost: string | null;
}): boolean {
  if (!requiresPaymentGateway(type.platform)) return true;
  return Boolean(type.gatewayHost?.trim());
}

export type GatewayPaymentRequest = {
  host: string;
  port: number;
  path: string;
  platform: PaymentPlatform;
  amount: number;
  reference: string;
  description?: string;
};

export type GatewayPaymentResult = {
  success: boolean;
  transactionId?: string;
  message?: string;
  error?: string;
};

export type GatewayHealthResult = {
  online: boolean;
  message?: string;
  error?: string;
};

function buildGatewayUrl(host: string, port: number, path: string): string {
  return `https://${host}:${port}${path}`;
}

function buildHealthUrl(host: string, port: number): string {
  return `https://${host}:${port}/api/health`;
}

async function resolveSafeTarget(host: string, port: number, path?: string) {
  try {
    return { target: await assertGatewayTargetSafe({ host, port, path }) };
  } catch (e) {
    if (e instanceof GatewayTargetError) {
      return { error: e.message };
    }
    console.error("Gateway target validation failed:", e);
    return { error: "Terminal manzilini tekshirib bo'lmadi" };
  }
}

export async function checkGatewayHealth(
  host: string,
  port: number,
  timeoutMs = 5000
): Promise<GatewayHealthResult> {
  if (!host.trim()) {
    return { online: false, error: "IP manzil kiritilmagan" };
  }

  const safe = await resolveSafeTarget(host, port);
  if (!safe.target) {
    return { online: false, error: safe.error };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(buildHealthUrl(safe.target.host, safe.target.port), {
      method: "GET",
      signal: controller.signal,
      cache: "no-store",
      redirect: "error",
    });

    if (res.ok) {
      return { online: true, message: "Terminal onlayn" };
    }

    return { online: false, error: `Terminal javob bermadi (${res.status})` };
  } catch (e) {
    console.error("Gateway health check failed:", e);
    const message =
      e instanceof Error && e.name === "AbortError"
        ? "Terminal javob bermadi (vaqt tugadi)"
        : "Terminal bilan aloqa yo'q";
    return { online: false, error: message };
  } finally {
    clearTimeout(timer);
  }
}

export async function processGatewayPayment(
  request: GatewayPaymentRequest,
  timeoutMs = 120000
): Promise<GatewayPaymentResult> {
  if (!request.host.trim()) {
    return { success: false, error: "To'lov terminali IP manzili sozlanmagan" };
  }

  // Saqlangan manzil eskirgan/qo'lda o'zgartirilgan bo'lishi mumkin — har safar qayta tekshiramiz
  const safe = await resolveSafeTarget(request.host, request.port, request.path);
  if (!safe.target) {
    return { success: false, error: safe.error };
  }
  const target = safe.target;

  if (process.env.PAYMENT_GATEWAY_MOCK === "true" && process.env.NODE_ENV !== "production") {
    await new Promise((r) => setTimeout(r, 800));
    return {
      success: true,
      transactionId: `MOCK-${Date.now()}`,
      message: "Test rejimida to'lov tasdiqlandi",
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(buildGatewayUrl(target.host, target.port, target.path), {
      method: "POST",
      redirect: "error",
      cache: "no-store",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        amount: request.amount,
        currency: "UZS",
        method: request.platform,
        reference: request.reference,
        description: request.description,
      }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      success?: boolean;
      transactionId?: string;
      message?: string;
      error?: string;
    };

    if (!res.ok) {
      return {
        success: false,
        error: data.error || data.message || `Terminal xatosi (${res.status})`,
      };
    }

    if (data.success === false) {
      return {
        success: false,
        error: data.error || data.message || "To'lov rad etildi",
      };
    }

    return {
      success: true,
      transactionId: data.transactionId || `TX-${Date.now()}`,
      message: data.message || "To'lov muvaffaqiyatli",
    };
  } catch (e) {
    const message =
      e instanceof Error && e.name === "AbortError"
        ? "Terminal javob bermadi (vaqt tugadi)"
        : "Terminal bilan aloqa yo'q";
    if (!(e instanceof Error && e.name === "AbortError")) {
      console.error("Gateway payment request failed:", e);
    }
    return { success: false, error: message };
  } finally {
    clearTimeout(timer);
  }
}
