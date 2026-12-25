import { NextResponse, type NextRequest } from "next/server";

/**
 * Tells the backend which visitor a request belongs to, so its rate limits count people and
 * not this website. The secret proves the note is ours; anything a visitor sent is replaced.
 */
export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.delete("x-kaveri-visitor");
  headers.delete("x-kaveri-proxy-secret");

  const secret = process.env.KAVERI_PROXY_SECRET;
  const visitor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim(); // set by Vercel itself
  if (secret && visitor) {
    headers.set("x-kaveri-visitor", visitor);
    headers.set("x-kaveri-proxy-secret", secret);
  }
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: "/api/:path*" };
