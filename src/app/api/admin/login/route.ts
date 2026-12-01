import {NextResponse} from "next/server";
import {
  checkCredentials,
  createSessionToken,
  isAdminConfigured,
  SESSION_COOKIE,
  sessionCookieOptions
} from "@/lib/admin/auth";

// Best-effort brute-force brake: 10 failed attempts per IP every 15 minutes.
const failures = new Map<string, {count: number; until: number}>();

export async function POST(request: Request) {
  if (!isAdminConfigured()) {
    return NextResponse.json({ok: false, code: "NOT_CONFIGURED"}, {status: 503});
  }
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const entry = failures.get(ip);
  if (entry && entry.until > Date.now() && entry.count >= 10) {
    return NextResponse.json({ok: false, code: "RATE_LIMITED"}, {status: 429});
  }

  const body = (await request.json().catch(() => ({}))) as {user?: string; password?: string};
  if (!checkCredentials(String(body.user ?? ""), String(body.password ?? ""))) {
    const fresh = !entry || entry.until < Date.now();
    failures.set(ip, {count: fresh ? 1 : entry.count + 1, until: fresh ? Date.now() + 15 * 60_000 : entry.until});
    return NextResponse.json({ok: false, code: "INVALID"}, {status: 401});
  }

  failures.delete(ip);
  const response = NextResponse.json({ok: true});
  response.cookies.set(SESSION_COOKIE, createSessionToken(), sessionCookieOptions);
  return response;
}
