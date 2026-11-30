import { NextResponse } from "next/server";
import { getDoorsWithStatus } from "@/src/lib/supabase";

// Endpoint de estado general de las 24 cajitas
// Calcula la fecha en servidor con zona America/Bogota
// y devuelve day, isUnlocked, isToday, isSpecial24 para los 24 días
export async function GET() {
  try {
    const { doors, error } = await getDoorsWithStatus();

    if (error) {
      // Si falla Supabase, usar mocks
      const mockDoors = (await import("@/src/data/mockDoors")).mockDoors;
      const mockResult = mockDoors.map((door: any) => ({
        day: door.day,
        isUnlocked: door.status === "opened",
        isToday: door.status === "today",
        isSpecial24: door.isSpecial24,
      }));
      return NextResponse.json(mockResult);
    }

    // Formato de respuesta estandarizado
    const result = doors.map((door: any) => ({
      day: door.day,
      isUnlocked: door.status === "opened",
      isToday: door.isToday,
      isSpecial24: door.isSpecial24,
    }));

    return NextResponse.json(result);
  } catch (err) {
    console.error("Error en /api/doors:", err);
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: "Error interno del servidor" },
      { status: 500 }
    );
  }
}