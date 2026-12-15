import { NextResponse, type NextRequest } from "next/server";
import { LARAVEL_URL } from "@/lib/session";

/** Proxy password reset link requests to Laravel without requiring an existing session cookie. */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body.email !== "string" || !body.email.trim()) {
    return NextResponse.json(
      { success: false, message: "Enter your work email address.", errors: { email: ["Enter your work email address."] } },
      { status: 422 },
    );
  }

  let res: Response;
  try {
    res = await fetch(`${LARAVEL_URL}/auth/forgot-password`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ email: body.email.trim() }),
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
