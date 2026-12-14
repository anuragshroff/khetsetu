import { NextResponse, type NextRequest } from "next/server";
import { CLIENT_HEADER, LARAVEL_URL, TOKEN_COOKIE, cookieOptions } from "@/lib/session";

/** W1 sign in: exchange email + password for a Sanctum token and keep it in an httpOnly cookie. */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body.email !== "string" || typeof body.password !== "string") {
    return NextResponse.json({ success: false, message: "Enter your email and password." }, { status: 422 });
  }

  let res: Response;
  try {
    res = await fetch(`${LARAVEL_URL}/auth/login`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ email: body.email, password: body.password, device_name: "web" }),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ success: false, message: "KhetSetu is not reachable right now. Try again in a minute." }, { status: 502 });
  }

  const json = await res.json().catch(() => ({ success: false, message: "Unexpected response from the server." }));
  if (!res.ok || !json?.data?.token) return NextResponse.json(json, { status: res.ok ? 502 : res.status });

  const out = NextResponse.json({ success: true, message: json.message, data: { user: json.data.user } });
  out.cookies.set(TOKEN_COOKIE, json.data.token, cookieOptions);
  return out;
}

/** Sign out: revoke the token in Laravel, then drop the cookie. */
export async function DELETE(request: NextRequest) {
  if (request.headers.get(CLIENT_HEADER) !== "web") return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  const token = request.cookies.get(TOKEN_COOKIE)?.value;
  if (token) {
    await fetch(`${LARAVEL_URL}/auth/logout`, {
      method: "POST",
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      cache: "no-store",
    }).catch(() => null);
  }
  const out = NextResponse.json({ success: true, message: "Signed out." });
  out.cookies.delete(TOKEN_COOKIE);
  return out;
}
