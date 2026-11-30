import { NextResponse, type NextRequest } from "next/server";

import { cleanCode, REFERRAL_COOKIE } from "@/lib/referrals";

// Invite link: /r/CODE remembers the referral for 30 days and opens the sign-up page.
export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const code = cleanCode((await params).code);
  const res = NextResponse.redirect(new URL(code ? `/register?ref=${code}` : "/register", request.url));
  if (code) {
    res.cookies.set(REFERRAL_COOKIE, code, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 30 * 24 * 60 * 60,
    });
  }
  return res;
}
