import { NextResponse } from "next/server";
import { getDoorByDayService } from "@/src/lib/doorsService";

// Endpoint individual seguro para una cajita específica
// Valida que la fecha actual en America/Bogota sea >= 2026-12-${day}
// Si aún no es el día, responde 403 con mensaje tierno
// Soporta ?preview=true&secret=... para testing
export async function GET(
  request: Request,
  { params }: { params: Promise<{ day: string }> }
) {
  const { day: dayParam } = await params;
  const day = parseInt(dayParam, 10);

  // Validar que day sea un número entre 1 y 24
  if (isNaN(day) || day < 1 || day > 24) {
    return NextResponse.json(
      { error: "INVALID_DAY", message: "Número de cajita inválido (1-24)" },
      { status: 400 }
    );
  }

  // Verificar modo preview (solo para creador)
  const { searchParams } = new URL(request.url);
  const isPreview = searchParams.get("preview") === "true";
  const previewSecret = searchParams.get("secret");

  if (isPreview) {
    if (!previewSecret || previewSecret !== process.env.PREVIEW_SECRET) {
      return NextResponse.json(
        { error: "INVALID_SECRET", message: "Secreto de preview inválido" },
        { status: 403 }
      );
    }
  }

  // Obtener la puerta con su estado
  const { door, error } = await getDoorByDayService(day);

  if (error || !door) {
    return NextResponse.json(
      { error: "NOT_FOUND", message: error?.message || "Puerta no encontrada" },
      { status: 404 }
    );
  }

  // Si no es modo preview y la cajita está bloqueada (aún no es su día)
  if (!isPreview && door.status === "locked") {
    return NextResponse.json(
      {
        error: "LOCKED",
        message: `Esta sorpresa se abre el ${door.day} de diciembre`,
      },
      { status: 403 }
    );
  }

  // Retornar los datos completos (foto, texto, etc.)
  // Pero SIEMPRE y cuando haya pasado la fecha o esté en modo preview
  return NextResponse.json({
    day: door.day,
    isUnlocked: door.status !== "locked",
    isToday: door.isToday,
    isSpecial24: door.isSpecial24,
    title: door.title,
    photoUrl: door.photoUrl,
    caption: door.caption,
    text: door.text,
    extraPhotos: door.extraPhotos,
  });
}