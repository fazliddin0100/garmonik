import { clientIpFromHeaders } from "@/lib/server/client-ip";
import { NextRequest, NextResponse } from "next/server";
import { loginUser } from "@/lib/kassa/auth";
import {
  authRateLimitKey,
  checkAuthRateLimit,
  clearAuthRateLimit,
  recordAuthFailure,
} from "@/lib/server/auth-rate-limit";
import { blockedIpResponse, isRequestIpBlocked } from "@/lib/server/ip-block";
import { z } from "zod";

const schema = z.object({
  login: z.string().min(1).max(100),
  password: z.string().min(1).max(200),
});

/**
 * Kassa login — boshqa loginlar bilan bir xil himoya: IP-blok, login+IP / IP / login bo'yicha
 * urinishlar cheklovi (lib/server/auth-rate-limit.ts).
 */
export async function POST(request: NextRequest) {
  if (await isRequestIpBlocked(request)) {
    return blockedIpResponse();
  }
  try {
    const body = await request.json();
    const { login, password } = schema.parse(body);
    const ip = clientIpFromHeaders(request.headers) || undefined;

    const rateKey = authRateLimitKey("kassa-login", login, ip ?? "");
    const limited = checkAuthRateLimit(rateKey);
    if (!limited.ok) {
      return NextResponse.json(
        { error: limited.error },
        { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
      );
    }

    const result = await loginUser(login, password, ip);

    if (!result.ok) {
      const fail = recordAuthFailure(rateKey);
      return NextResponse.json(
        { error: fail.ok ? result.error : fail.error },
        { status: fail.ok ? 401 : 429 },
      );
    }
    clearAuthRateLimit(rateKey);

    return NextResponse.json({
      role: result.user.role,
      fullName: result.user.fullName,
    });
  } catch {
    return NextResponse.json({ error: "Noto'g'ri so'rov" }, { status: 400 });
  }
}
