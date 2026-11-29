import { NextRequest, NextResponse } from "next/server";
import { destroySession } from "@/lib/auth";

export async function POST(req: NextRequest) {
  await destroySession();
  const url = new URL("/", req.url);
  return NextResponse.redirect(url, 303);
}

// GET deliberately NOT supported: logout is POST-only so a cross-site image
// or link cannot terminate a session (logout-CSRF).
