/** The Sanctum token lives in an httpOnly cookie; the browser only ever talks to /api/ks. */
export const TOKEN_COOKIE = "ks_token";
export const TOKEN_MAX_AGE = 60 * 60 * 24 * 14; // matches the 14-day token issued by POST /auth/login

/** Server-side base URL of the Laravel API (not exposed to the browser). */
export const LARAVEL_URL = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

/** Mutations through the proxy must carry this header: cross-site forms cannot set it, and cross-origin fetches with it fail CORS preflight. */
export const CLIENT_HEADER = "x-ks-client";

export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: TOKEN_MAX_AGE,
};
