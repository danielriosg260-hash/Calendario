import { NextResponse } from "next/server";
import { getDoorByDayService } from "@/src/lib/doorsService";
import { isValidPreviewSession, PREVIEW_COOKIE_NAME } from "@/src/lib/previewAuth";
import { OfficialTimeUnavailableError } from "@/src/lib/officialBogotaTime";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ day: string }> },
) {
  const { day: dayParam } = await params;
  const day = Number.parseInt(dayParam, 10);
  if (!Number.isInteger(day) || day < 1 || day > 24) {
    return NextResponse.json(
      { error: "INVALID_DAY", message: "Número de cajita inválido (1-24)" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const cookieHeader = request.headers.get("cookie") ?? "";
  const previewCookie = cookieHeader
    .split(";")
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(`${PREVIEW_COOKIE_NAME}=`))
    ?.slice(PREVIEW_COOKIE_NAME.length + 1);
  const preview = isValidPreviewSession(previewCookie);

  let result: Awaited<ReturnType<typeof getDoorByDayService>>;
  try {
    result = await getDoorByDayService(day);
  } catch (error) {
    if (error instanceof OfficialTimeUnavailableError) {
      return NextResponse.json(
        { error: "OFFICIAL_TIME_UNAVAILABLE", message: "No se pudo verificar la fecha oficial" },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }
    console.error("Error al consultar la cajita:", error);
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: "Error interno del servidor" },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { door, error } = result;
  if (error || !door) {
    return NextResponse.json(
      { error: "NOT_FOUND", message: error?.message || "Puerta no encontrada" },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!preview && door.status === "locked") {
    return NextResponse.json(
      { error: "LOCKED", message: "ey ey ey no te apresures pequeña" },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    {
      day: door.day,
      isUnlocked: door.status !== "locked" || preview,
      isToday: door.isToday || preview,
      isSpecial24: door.isSpecial24,
      title: door.title,
      photoUrl: door.photoUrl,
      caption: door.caption,
      phrase: door.phrase,
      text: door.text,
      extraPhotos: door.extraPhotos,
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } },
  );
}
