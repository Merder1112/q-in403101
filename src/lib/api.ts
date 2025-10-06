import "server-only";

import { cookies } from "next/headers";

export const API_BASE_URL = process.env.API_BASE_URL;
export const API_KEY = process.env.API_KEY;
export const AUTH_COOKIE_NAME = process.env.AUTH_COOKIE_NAME ?? "token";

export class MissingApiConfigError extends Error {
  constructor() {
    super("API_BASE_URL is not configured. Set API_BASE_URL in your environment.");
    this.name = "MissingApiConfigError";
  }
}

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export type ApiRequestOptions = {
  path: string;
  method?: string;
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
  headers?: HeadersInit;
  auth?: boolean;
  token?: string | null;
  cache?: RequestCache;
};

export function isProduction() {
  return process.env.NODE_ENV === "production";
}

function ensureBaseUrl(): asserts API_BASE_URL is string {
  if (!API_BASE_URL) {
    throw new MissingApiConfigError();
  }
}

export function isApiConfigured() {
  return Boolean(API_BASE_URL);
}

async function getAuthToken() {
  const cookieStore = await cookies();
  return cookieStore.get(AUTH_COOKIE_NAME)?.value ?? null;
}

export async function apiRequest<T>({ path, method, body, query, headers, auth = true, token, cache = "no-store" }: ApiRequestOptions): Promise<T> {
  ensureBaseUrl();

  const url = new URL(path, API_BASE_URL);
  if (query) {
    Object.entries(query)
      .filter(([, value]) => value !== undefined && value !== null && value !== "")
      .forEach(([key, value]) => url.searchParams.append(key, String(value)));
  }

  const requestHeaders = new Headers(headers);

  if (API_KEY) {
    requestHeaders.set("x-api-key", API_KEY);
  }

  const shouldAuth = auth ?? true;
  if (shouldAuth) {
    const accessToken = token ?? (await getAuthToken());
    if (accessToken) {
      requestHeaders.set("Authorization", `Bearer ${accessToken}`);
    }
  }

  const init: RequestInit = {
    method: method ?? (body ? "POST" : "GET"),
    headers: requestHeaders,
    cache,
  };

  if (body !== undefined && body !== null) {
    if (body instanceof FormData || body instanceof Blob || typeof body === "string" || body instanceof ArrayBuffer || ArrayBuffer.isView(body)) {
      init.body = body as BodyInit;
    } else {
      if (!requestHeaders.has("Content-Type")) {
        requestHeaders.set("Content-Type", "application/json");
      }
      init.body = JSON.stringify(body);
    }
  }

  const response = await fetch(url, init);

  const raw = await safeReadBody(response);
  if (!response.ok) {
    const message = typeof raw === "object" && raw && "message" in raw ? String(raw.message) : response.statusText || "Request failed";
    throw new ApiError(response.status, message, raw);
  }

  return raw as T;
}

async function safeReadBody(response: Response) {
  if (response.status === 204) return undefined;

  const text = await response.text();
  if (!text) return undefined;

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
