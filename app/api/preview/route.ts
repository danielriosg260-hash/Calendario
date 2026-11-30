import { NextResponse } from "next/server";
import {
  createPreviewSession,
  PREVIEW_COOKIE_NAME,
  validatePreviewSecret,
} from "@/src/lib/previewAuth";

export async function POST(request: Request) {
  let candidate: unknown;
  try {
    const body: unknown = await request.json();
    candidate = body && typeof body === "object" && "secret" in body ? body.secret : undefined;
  } catch {
    return NextResponse.json(
      { error: "PREVIEW_UNAVAILABLE" },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!validatePreviewSecret(candidate)) {
    return NextResponse.json(
      { error: "PREVIEW_UNAVAILABLE" },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const session = createPreviewSession();
  if (!session) {
    return NextResponse.json(
      { error: "PREVIEW_UNAVAILABLE" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  const response = NextResponse.json(
    { active: true },
    { headers: { "Cache-Control": "no-store" } },
  );
  response.cookies.set(PREVIEW_COOKIE_NAME, session.value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: session.maxAge,
  });
  return response;
}

export async function DELETE() {
  const response = NextResponse.json(
    { active: false },
    { headers: { "Cache-Control": "no-store" } },
  );
  response.cookies.set(PREVIEW_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
