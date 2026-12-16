import { NextResponse, type NextRequest } from "next/server";
import { LARAVEL_URL, TOKEN_COOKIE, cookieOptions } from "@/lib/session";

/** Verify phone OTP with Laravel and store the portal session token in an httpOnly cookie. */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body.phone !== "string" || typeof body.code !== "string") {
    return NextResponse.json(
      { success: false, message: "Enter your mobile number and 6-digit code." },
      { status: 422 },
    );
  }

  let res: Response;
  try {
    res = await fetch(`${LARAVEL_URL}/auth/otp/verify`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({
        phone: body.phone.trim(),
        code: body.code.trim(),
        device_name: "web",
      }),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "KhetSetu is not reachable right now. Try again in a minute." },
      { status: 502 },
    );
  }

  const json = await res.json().catch(() => ({ success: false, message: "Unexpected response from the server." }));
  if (!res.ok || !json?.data?.token) {
    return NextResponse.json(json, { status: res.ok ? 502 : res.status });
  }

  const workspaces = Array.isArray(json?.data?.user?.workspaces) ? json.data.user.workspaces : [];
  if (workspaces.length === 0) {
    return NextResponse.json(
      {
        success: false,
        message: "No buyer or portal account is linked to this phone number. Create a buyer account or sign in with your work email.",
      },
      { status: 403 },
    );
  }

  const out = NextResponse.json({ success: true, message: json.message, data: { user: json.data.user } });
  out.cookies.set(TOKEN_COOKIE, json.data.token, cookieOptions);
  return out;
}
