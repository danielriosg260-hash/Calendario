import { NextResponse } from "next/server";
import { getAllDoorsWithStatus } from "@/src/lib/doorsService";
import { isValidPreviewSession, PREVIEW_COOKIE_NAME } from "@/src/lib/previewAuth";
import {
  getBogotaDateString,
  getOfficialBogotaTime,
  OfficialTimeUnavailableError,
} from "@/src/lib/officialBogotaTime";

// Endpoint de estado general de las 24 cajitas
// Calcula la fecha en servidor con zona America/Bogota
// y devuelve day, isUnlocked, isToday, isSpecial24 para los 24 días
export async function GET(request: Request) {
  try {
    const officialNow = await getOfficialBogotaTime();
    const cookieHeader = request.headers.get("cookie") ?? "";
    const previewCookie = cookieHeader
      .split(";")
      .map((cookie) => cookie.trim())
      .find((cookie) => cookie.startsWith(`${PREVIEW_COOKIE_NAME}=`))
      ?.slice(PREVIEW_COOKIE_NAME.length + 1);
    const preview = isValidPreviewSession(previewCookie);
    const doors = (await getAllDoorsWithStatus()).map((door) => {
      const status = preview ? "today" as const : door.status;
      const safeDoor = {
        ...door,
        status,
        isToday: preview || door.isToday,
      };

      // No enviar contenido completo de cajitas futuras al navegador.
      if (!preview && door.status === "locked") {
        return { ...safeDoor, photoUrl: "", extraPhotos: [], text: "" };
      }
      return safeDoor;
    });

    return NextResponse.json(doors, {
      headers: {
        "Cache-Control": "no-store, max-age=0",
        "X-Preview-Mode": preview ? "active" : "inactive",
        "X-Bogota-Date": getBogotaDateString(officialNow),
      },
    });
  } catch (err) {
    if (err instanceof OfficialTimeUnavailableError) {
      return NextResponse.json(
        { error: "OFFICIAL_TIME_UNAVAILABLE", message: "No se pudo verificar la fecha oficial" },
        { status: 503, headers: { "Cache-Control": "no-store, max-age=0" } },
      );
    }
    console.error("Error en /api/doors:", err);
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
