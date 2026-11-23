import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

/**
 * To'lov terminali (gateway) manzilini SSRF dan himoyalash.
 *
 * Qoidalar:
 *  - host: faqat hostname yoki oddiy IPv4 (sxema, port, yo'l, login yo'q);
 *  - loopback, link-local (169.254.x.x — cloud metadata), 0.0.0.0, multicast
 *    va shunga o'xshash manzillar har doim taqiqlanadi;
 *  - ichki tarmoq (10/8, 172.16/12, 192.168/16, 100.64/10, fc00::/7) faqat
 *    KASSA_GATEWAY_HOSTS ruxsat ro'yxatida bo'lsa ruxsat etiladi;
 *  - KASSA_GATEWAY_HOSTS (vergul bilan ajratilgan hostname, IP yoki IPv4 CIDR,
 *    masalan "192.168.1.0/24,terminal.klinika.uz") o'rnatilgan bo'lsa, faqat
 *    ro'yxatdagi manzillarga ruxsat beriladi;
 *  - port 1-65535, yo'l "/" bilan boshlanadi.
 */

export class GatewayTargetError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GatewayTargetError";
  }
}

const HOSTNAME_RE =
  /^(?=.{1,253}$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/i;
const STRICT_IPV4_RE = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;
const PATH_RE = /^\/(?!\/)[A-Za-z0-9\-._~/%]*$/;

type AllowEntry =
  | { kind: "host"; value: string }
  | { kind: "cidr4"; base: number; mask: number };

function ipv4ToInt(ip: string): number {
  return ip.split(".").reduce((acc, part) => ((acc << 8) | Number(part)) >>> 0, 0);
}

function inCidr4(ip: string, cidr: string): boolean {
  const [base, bitsRaw] = cidr.split("/");
  const bits = Number(bitsRaw);
  const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
  return (ipv4ToInt(ip) & mask) === (ipv4ToInt(base) & mask);
}

function parseAllowlist(): AllowEntry[] {
  const raw = process.env.KASSA_GATEWAY_HOSTS?.trim();
  if (!raw) return [];
  const entries: AllowEntry[] = [];
  for (const item of raw.split(",")) {
    const value = item.trim().toLowerCase();
    if (!value) continue;
    const cidr = value.match(/^(\d+\.\d+\.\d+\.\d+)\/(\d{1,2})$/);
    if (cidr && STRICT_IPV4_RE.test(cidr[1]) && Number(cidr[2]) <= 32) {
      const bits = Number(cidr[2]);
      const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
      entries.push({ kind: "cidr4", base: ipv4ToInt(cidr[1]) & mask, mask });
      continue;
    }
    entries.push({ kind: "host", value });
  }
  return entries;
}

function allowlistMatchesHost(entries: AllowEntry[], host: string): boolean {
  return entries.some((e) => e.kind === "host" && e.value === host);
}

function allowlistMatchesIp(entries: AllowEntry[], ip: string): boolean {
  if (isIP(ip) !== 4) {
    return entries.some((e) => e.kind === "host" && e.value === ip.toLowerCase());
  }
  const n = ipv4ToInt(ip);
  return entries.some(
    (e) => (e.kind === "cidr4" && (n & e.mask) === e.base) || (e.kind === "host" && e.value === ip)
  );
}

type IpClass = "public" | "private" | "forbidden";

function classifyIpv4(ip: string): IpClass {
  const forbidden = [
    "0.0.0.0/8", // "this" network
    "127.0.0.0/8", // loopback
    "169.254.0.0/16", // link-local, cloud metadata
    "192.0.0.0/24",
    "192.0.2.0/24",
    "198.18.0.0/15",
    "198.51.100.0/24",
    "203.0.113.0/24",
    "224.0.0.0/4", // multicast
    "240.0.0.0/4", // reserved + broadcast
  ];
  if (forbidden.some((c) => inCidr4(ip, c))) return "forbidden";
  const priv = ["10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16", "100.64.0.0/10"];
  if (priv.some((c) => inCidr4(ip, c))) return "private";
  return "public";
}

function classifyIp(ip: string): IpClass {
  const version = isIP(ip);
  if (version === 4) return classifyIpv4(ip);
  if (version !== 6) return "forbidden";

  const lower = ip.toLowerCase();
  const mapped = lower.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return classifyIpv4(mapped[1]);
  if (lower === "::" || lower === "::1") return "forbidden";
  if (/^fe[89ab]/.test(lower)) return "forbidden"; // link-local fe80::/10
  if (/^ff/.test(lower)) return "forbidden"; // multicast
  if (/^f[cd]/.test(lower)) return "private"; // ULA fc00::/7
  if (lower.startsWith("::ffff:") || lower.startsWith("64:ff9b:")) return "forbidden";
  return "public";
}

function assertIpAllowed(ip: string, entries: AllowEntry[], hostAllowlisted: boolean) {
  const cls = classifyIp(ip);
  if (cls === "forbidden") {
    throw new GatewayTargetError(
      "Bu manzilga ruxsat yo'q (loopback, link-local yoki maxsus IP diapazoni)"
    );
  }
  if (hostAllowlisted || allowlistMatchesIp(entries, ip)) {
    return;
  }
  if (entries.length > 0) {
    throw new GatewayTargetError(
      "Terminal manzili ruxsat etilgan ro'yxatda yo'q (KASSA_GATEWAY_HOSTS)"
    );
  }
  if (cls === "private") {
    throw new GatewayTargetError(
      "Ichki tarmoq IP manzili (masalan 192.168.x.x) faqat KASSA_GATEWAY_HOSTS ruxsat ro'yxatida bo'lsa ishlatiladi"
    );
  }
}

export type GatewayTarget = { host: string; port: number; path: string };

/**
 * Sintaktik va statik tekshiruv (DNS so'rovisiz). Saqlashdan oldin ishlatiladi.
 * Normallashtirilgan qiymatlarni qaytaradi.
 */
export function validateGatewayTarget(input: {
  host: string;
  port: number;
  path?: string;
}): GatewayTarget {
  const host = input.host.trim().toLowerCase();
  if (!host) {
    throw new GatewayTargetError("IP manzil kiritilmagan");
  }

  if (!Number.isInteger(input.port) || input.port < 1 || input.port > 65535) {
    throw new GatewayTargetError("Port 1 dan 65535 gacha bo'lishi kerak");
  }

  const path = input.path === undefined ? "/" : input.path.trim();
  if (!PATH_RE.test(path)) {
    throw new GatewayTargetError(
      "Yo'l \"/\" bilan boshlanishi va faqat lotin harflari, raqamlar, - _ . / belgilaridan iborat bo'lishi kerak"
    );
  }

  const isNumericLike = /^[\d.]+$/.test(host) || /(^|\.)0x/i.test(host);
  if (isNumericLike) {
    if (!STRICT_IPV4_RE.test(host)) {
      throw new GatewayTargetError("IP manzil noto'g'ri formatda");
    }
  } else if (!HOSTNAME_RE.test(host)) {
    throw new GatewayTargetError(
      "Manzil faqat hostname yoki IPv4 bo'lishi kerak (http://, port yoki yo'lsiz)"
    );
  }

  const entries = parseAllowlist();
  if (STRICT_IPV4_RE.test(host)) {
    assertIpAllowed(host, entries, false);
  } else {
    if (host === "localhost" || host.endsWith(".localhost")) {
      throw new GatewayTargetError("Bu manzilga ruxsat yo'q (localhost)");
    }
    if (entries.length > 0 && !allowlistMatchesHost(entries, host)) {
      throw new GatewayTargetError(
        "Terminal manzili ruxsat etilgan ro'yxatda yo'q (KASSA_GATEWAY_HOSTS)"
      );
    }
  }

  return { host, port: input.port, path };
}

/**
 * So'rov yuborishdan oldin to'liq tekshiruv: statik qoidalar + DNS natijasidagi
 * barcha IP manzillar ham tekshiriladi (DNS orqali ichki tarmoqqa yo'naltirishdan himoya).
 */
export async function assertGatewayTargetSafe(input: {
  host: string;
  port: number;
  path?: string;
}): Promise<GatewayTarget> {
  const target = validateGatewayTarget(input);
  if (STRICT_IPV4_RE.test(target.host)) {
    return target;
  }

  const entries = parseAllowlist();
  const hostAllowlisted = allowlistMatchesHost(entries, target.host);

  let addresses: Array<{ address: string }>;
  try {
    addresses = await lookup(target.host, { all: true, verbatim: true });
  } catch {
    throw new GatewayTargetError("Terminal manzili topilmadi (DNS)");
  }
  if (addresses.length === 0) {
    throw new GatewayTargetError("Terminal manzili topilmadi (DNS)");
  }
  for (const { address } of addresses) {
    assertIpAllowed(address, entries, hostAllowlisted);
  }
  return target;
}
