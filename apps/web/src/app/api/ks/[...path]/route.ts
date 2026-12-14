import { NextResponse, type NextRequest } from "next/server";
import { CLIENT_HEADER, LARAVEL_URL, TOKEN_COOKIE } from "@/lib/session";

/** Forwards /api/ks/<path> to the Laravel API with the session's bearer token. */
async function forward(request: NextRequest, ctx: RouteContext<"/api/ks/[...path]">) {
  const { path } = await ctx.params;
  if (path.some((s) => s === "." || s === ".." || s.includes("/") || s.includes("\\"))) {
    return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  }
  if (request.method !== "GET" && request.headers.get(CLIENT_HEADER) !== "web") {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }
  const token = request.cookies.get(TOKEN_COOKIE)?.value;
  if (!token) return NextResponse.json({ success: false, message: "Please sign in again." }, { status: 401 });

  const url = `${LARAVEL_URL}/${path.map(encodeURIComponent).join("/")}${request.nextUrl.search}`;
  const body = request.method === "GET" || request.method === "HEAD" ? undefined : await request.text();

  let res: Response;
  try {
    res = await fetch(url, {
      method: request.method,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(request.headers.get("idempotency-key") ? { "Idempotency-Key": request.headers.get("idempotency-key")! } : {}),
      },
      body: body || undefined,
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ success: false, message: "KhetSetu is not reachable right now." }, { status: 502 });
  }

  const out = new NextResponse(res.status === 204 ? null : await res.text(), {
    status: res.status,
    headers: { "Content-Type": res.headers.get("content-type") ?? "application/json" },
  });
  if (res.status === 401) out.cookies.delete(TOKEN_COOKIE);
  return out;
}

export { forward as GET, forward as POST, forward as PATCH, forward as PUT, forward as DELETE };
