import { NextResponse } from "next/server";
import { SESSION_COOKIE, EMPRESA_ATIVA_COOKIE } from "@/lib/auth/jwt";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(SESSION_COOKIE);
  response.cookies.delete(EMPRESA_ATIVA_COOKIE);
  return response;
}
