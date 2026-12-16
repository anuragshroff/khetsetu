import { NextResponse, type NextRequest } from "next/server";
import { LARAVEL_URL, TOKEN_COOKIE, cookieOptions } from "@/lib/session";

/** W2 buyer registration: create buyer account, receive Sanctum token, store in httpOnly cookie. */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body.email !== "string" || typeof body.password !== "string") {
    return NextResponse.json({ success: false, message: "Please complete all required fields." }, { status: 422 });
  }

  let res: Response;
  try {
    res = await fetch(`${LARAVEL_URL}/auth/register`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({
        name: body.name,
        phone: body.phone,
        company_name: body.company_name,
        email: body.email,
        password: body.password,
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

  const out = NextResponse.json(
    { success: true, message: json.message, data: { user: json.data.user } },
    { status: 201 },
  );
  out.cookies.set(TOKEN_COOKIE, json.data.token, cookieOptions);
  return out;
}
