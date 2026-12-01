import {createHmac, timingSafeEqual} from "node:crypto";
import {cookies} from "next/headers";

/**
 * Single-user admin login. Credentials live only in server env vars
 * (ADMIN_USER, ADMIN_PASSWORD, ADMIN_SESSION_SECRET), never in git. The
 * session is an HMAC-signed, httpOnly cookie that expires after 8 hours.
 */
export const SESSION_COOKIE = "alva_admin";
const SESSION_HOURS = 8;

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

function secret(): string | null {
  const value = process.env.ADMIN_SESSION_SECRET;
  return value && value.length >= 32 ? value : null;
}

export function isAdminConfigured(): boolean {
  return Boolean(process.env.ADMIN_USER && process.env.ADMIN_PASSWORD && secret());
}

export function checkCredentials(user: string, password: string): boolean {
  if (!isAdminConfigured()) return false;
  // Evaluate both so timing does not reveal which one failed.
  const okUser = safeEqual(user, process.env.ADMIN_USER!);
  const okPass = safeEqual(password, process.env.ADMIN_PASSWORD!);
  return okUser && okPass;
}

function sign(payload: string): string {
  return createHmac("sha256", secret()!).update(payload).digest("base64url");
}

export function createSessionToken(): string {
  const expires = Date.now() + SESSION_HOURS * 3600 * 1000;
  const payload = `admin.${expires}`;
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!token || !secret()) return false;
  const lastDot = token.lastIndexOf(".");
  const payload = token.slice(0, lastDot);
  const signature = token.slice(lastDot + 1);
  if (!safeEqual(signature, sign(payload))) return false;
  const expires = Number(payload.split(".")[1]);
  return Number.isFinite(expires) && expires > Date.now();
}

export async function isAuthenticated(): Promise<boolean> {
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE)?.value);
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "strict" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_HOURS * 3600
};
