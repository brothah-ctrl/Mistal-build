import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "dothost.co";
const AUTH_COOKIE = "dothost_token";

const PROTECTED_PREFIXES = ["/dashboard", "/studio", "/agency"];

function getSecretKey(): Uint8Array | null {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) return null;
  return new TextEncoder().encode(secret);
}

async function hasValidSession(request: NextRequest): Promise<boolean> {
  const token = request.cookies.get(AUTH_COOKIE)?.value;
  if (!token) return false;
  const key = getSecretKey();
  if (!key) return false;
  try {
    await jwtVerify(token, key);
    return true;
  } catch {
    return false;
  }
}

function isLocalHost(host: string): boolean {
  return (
    host.startsWith("localhost") ||
    host.startsWith("127.0.0.1") ||
    host.startsWith("0.0.0.0") ||
    host.startsWith("[::1]")
  );
}

function resolveTenantSegment(host: string): string | null {
  const hostname = host.split(":")[0].toLowerCase();

  if (hostname === ROOT_DOMAIN || hostname === `www.${ROOT_DOMAIN}`) return null;
  if (isLocalHost(hostname)) {
    if (hostname.endsWith(`.${ROOT_DOMAIN}`)) {
      return hostname.slice(0, -1 * (ROOT_DOMAIN.length + 1));
    }
    return null;
  }

  if (hostname.endsWith(`.${ROOT_DOMAIN}`)) {
    const subdomain = hostname.slice(0, -1 * (ROOT_DOMAIN.length + 1));
    if (!subdomain || subdomain === "www" || subdomain.includes(".")) return null;
    return subdomain;
  }

  return `custom-${hostname}`;
}

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = request.headers.get("host") ?? "";

  if (PROTECTED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    const authenticated = await hasValidSession(request);
    if (!authenticated) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  const tenantSegment = resolveTenantSegment(host);
  if (!tenantSegment) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = `/sites/${tenantSegment}${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|api/|robots.txt|sitemap.xml|manifest.json|site.webmanifest).*)",
  ],
};
