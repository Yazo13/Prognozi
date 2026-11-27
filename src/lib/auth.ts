import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";

const COOKIE = "sp_admin";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 დღე

function secret(): Uint8Array {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET უნდა იყოს მინიმუმ 32 სიმბოლო");
  return new TextEncoder().encode(s);
}

export function checkPassword(input: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) throw new Error("ADMIN_PASSWORD არ არის მითითებული");
  // ჰეშირება სიგრძის გაჟონვის თავიდან ასაცილებლად
  const a = createHash("sha256").update(input).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

export async function createSession(): Promise<void> {
  const token = await new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

export async function isAdmin(): Promise<boolean> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    return payload.role === "admin";
  } catch {
    return false;
  }
}

/** ყველა ადმინ გვერდსა და server action-ში გამოიძახება */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
}

/* მარტივი შეზღუდვა შესვლის მცდელობებზე (ერთი პროცესის მეხსიერებაში) */
const attempts = new Map<string, { n: number; until: number }>();
export function loginThrottle(key: string): { blocked: boolean; fail: () => void; ok: () => void } {
  const now = Date.now();
  const rec = attempts.get(key);
  const blocked = !!rec && rec.n >= 5 && rec.until > now;
  return {
    blocked,
    fail: () => {
      const r = attempts.get(key);
      const n = r && r.until > now ? r.n + 1 : 1;
      attempts.set(key, { n, until: now + 15 * 60 * 1000 });
    },
    ok: () => attempts.delete(key),
  };
}
