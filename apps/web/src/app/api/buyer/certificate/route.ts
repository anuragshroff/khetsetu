import { NextResponse, type NextRequest } from "next/server";
import { CLIENT_HEADER, LARAVEL_URL, TOKEN_COOKIE } from "@/lib/session";

/** Forwards multipart GST certificate upload to Laravel with the session's bearer token. */
export async function POST(request: NextRequest) {
  if (request.headers.get(CLIENT_HEADER) !== "web") {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  const token = request.cookies.get(TOKEN_COOKIE)?.value;
  if (!token) {
    return NextResponse.json({ success: false, message: "Please sign in again." }, { status: 401 });
  }

  const formData = await request.formData().catch(() => null);
  if (!formData || !formData.get("file")) {
    return NextResponse.json({ success: false, message: "Choose a GST certificate file to upload." }, { status: 422 });
  }

  let res: Response;
  try {
    res = await fetch(`${LARAVEL_URL}/buyer/profile/certificate`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: formData,
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ success: false, message: "KhetSetu is not reachable right now." }, { status: 502 });
  }

  const json = await res.json().catch(() => ({ success: false, message: "Unexpected response from the server." }));
  const out = NextResponse.json(json, { status: res.status });
  if (res.status === 401) out.cookies.delete(TOKEN_COOKIE);
  return out;
}
