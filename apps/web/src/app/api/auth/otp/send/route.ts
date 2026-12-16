import { NextResponse, type NextRequest } from "next/server";
import { LARAVEL_URL } from "@/lib/session";

/** Proxy phone OTP request to Laravel for portal sign-in. */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body.phone !== "string" || !body.phone.trim()) {
    return NextResponse.json(
      { success: false, message: "Enter your mobile number.", errors: { phone: ["Enter your mobile number."] } },
      { status: 422 },
    );
  }

  let res: Response;
  try {
    res = await fetch(`${LARAVEL_URL}/auth/otp/send`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ phone: body.phone.trim() }),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "KhetSetu is not reachable right now. Try again in a minute." },
      { status: 502 },
    );
  }

  const json = await res.json().catch(() => ({ success: false, message: "Unexpected response from the server." }));
  return NextResponse.json(json, { status: res.status });
}
