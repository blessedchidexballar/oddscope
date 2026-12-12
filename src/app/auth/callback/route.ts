
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const url = new URL(request.url);

  const code = url.searchParams.get("code");

  if (code) {
    const redirectUrl = new URL("/auth/complete", url.origin);
    redirectUrl.searchParams.set("code", code);
    return NextResponse.redirect(redirectUrl);
  }

  return NextResponse.redirect(
    new URL("/login?message=confirmation_failed", url.origin)
  );
}
