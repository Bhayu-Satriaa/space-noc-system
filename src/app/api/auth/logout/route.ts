import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_SESI, logout } from "@/lib/auth";

export async function POST(req: NextRequest) {
  await logout(req.cookies.get(COOKIE_SESI)?.value);
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(COOKIE_SESI);
  return res;
}
