import "server-only";

import { cookies } from "next/headers";

import { apiRequest, ApiError, AUTH_COOKIE_NAME, isProduction, MissingApiConfigError } from "@/lib/api";

export type SessionUser = {
  id: string;
  name: string;
  email?: string;
  studentId?: string;
  year?: number;
  program?: string;
};

export const USER_COOKIE_NAME = "in403-user";

export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: isProduction(),
  path: "/",
};

export async function login(email: string, password: string) {
  if (!email || !password) {
    throw new Error("Email and password are required");
  }

  const loginPathRaw = process.env.API_LOGIN_PATH;
  const loginPathClean = loginPathRaw ? loginPathRaw.split("#")[0].trim() : "/auth/login";
  const normalizedPath = loginPathClean.startsWith("/") ? loginPathClean : `/${loginPathClean}`;

  let payload: unknown;
  try {
    payload = await apiRequest({
      path: normalizedPath,
      method: "POST",
      body: { email, password },
      auth: false,
    });
  } catch (error) {
    if (error instanceof MissingApiConfigError) {
      throw new Error("ยังไม่ได้ตั้งค่า API_BASE_URL ในไฟล์ .env.local");
    }
    if (error instanceof ApiError) {
      throw new Error(error.details && typeof error.details === "object" && "message" in error.details ? String(error.details.message) : error.message);
    }
    throw error;
  }

  const envelope = extractEnvelope(payload);
  const token = extractToken(envelope);
  const userPayload = extractUserPayload(envelope, email);
  const user = toSessionUser(userPayload);
  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE_NAME, token, SESSION_COOKIE_OPTIONS);
  cookieStore.set(USER_COOKIE_NAME, JSON.stringify(user), SESSION_COOKIE_OPTIONS);
  return user;
}

export async function logout() {
  const cookieStore = await cookies();
  cookieStore.delete(AUTH_COOKIE_NAME);
  cookieStore.delete(USER_COOKIE_NAME);
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(USER_COOKIE_NAME)?.value;
  if (!raw) return null;

  try {
    const data = JSON.parse(raw);
    return toSessionUser(data);
  } catch {
    cookieStore.delete(USER_COOKIE_NAME);
    return null;
  }
}

export function toSessionUser(user: unknown): SessionUser {
  if (!user || typeof user !== "object") {
    throw new Error("Invalid user payload");
  }

  const source = user as Record<string, unknown>;
  const id = String(source.id ?? source.userId ?? source.uuid ?? "");
  if (!id) {
    throw new Error("User payload missing identifier");
  }

  const name = String(source.name ?? source.fullName ?? source.displayName ?? "").trim();
  if (!name) {
    throw new Error("User payload missing name");
  }

  const normalized: SessionUser = {
    id,
    name,
  };

  if (typeof source.email === "string") normalized.email = source.email;
  if (typeof source.studentId === "string") normalized.studentId = source.studentId;
  if (typeof source.year === "number") normalized.year = source.year;
  if (typeof source.program === "string") normalized.program = source.program;

  return normalized;
}

function extractEnvelope(payload: unknown): Record<string, unknown> {
  if (!payload || typeof payload !== "object") {
    throw new Error("ไม่สามารถเข้าสู่ระบบได้ (ข้อมูลไม่ถูกต้อง)");
  }
  const source = payload as Record<string, unknown>;
  const inner = source.data && typeof source.data === "object" ? (source.data as Record<string, unknown>) : source;
  return inner;
}

function extractToken(envelope: Record<string, unknown>): string {
  const candidates = ["token", "accessToken", "access_token", "jwt", "authToken", "sessionToken"];
  for (const key of candidates) {
    const value = envelope[key];
    if (typeof value === "string" && value.trim()) {
      return value;
    }
  }
  throw new Error("ไม่สามารถเข้าสู่ระบบได้ (ไม่พบ token)");
}

function extractUserPayload(envelope: Record<string, unknown>, fallbackEmail: string) {
  const candidates = [
    envelope.user,
    envelope.profile,
    envelope.account,
    envelope.member,
    envelope.student,
  ];

  for (const candidate of candidates) {
    if (candidate && typeof candidate === "object") {
      const enriched = candidate as Record<string, unknown>;
      if (!("email" in enriched) && fallbackEmail) {
        enriched.email = fallbackEmail;
      }
      return enriched;
    }
  }

  return {
    id: envelope.userId ?? envelope._id ?? envelope.id ?? fallbackEmail,
    name:
      envelope.name ??
      envelope.fullName ??
      envelope.displayName ??
      (typeof fallbackEmail === "string" ? fallbackEmail.split("@")[0] : "ผู้ใช้ IN403"),
    email: envelope.email ?? fallbackEmail,
  };
}
