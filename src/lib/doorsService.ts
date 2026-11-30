/**
 * Capa de servicio para puertas del calendario de adviento.
 * 
 * Lee de la tabla `advent_doors` en Supabase si las variables de entorno
 * NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY están configuradas.
 * 
 * Si no lo están, hace fallback automático a src/data/mockDoors.ts.
 * 
 * Este archivo está diseñado para usarse tanto en el servidor (API routes)
 * como en componentes del cliente cuando se necesita datos dinámicos.
 */

import { getDoorsWithStatus, getDoorByDay, upsertDoor } from "./supabase";
import { mockDoors } from "../data/mockDoors";

// Verificar si Supabase está configurado
const hasSupabaseConfig =
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
  process.env.SUPABASE_SERVICE_ROLE_KEY;

// Tipo para la respuesta del servicio
export interface DoorWithStatus {
  day: number;
  title: string;
  photoUrl: string;
  extraPhotos?: string[];
  caption: string;
  text: string;
  status: "locked" | "today" | "opened";
  isToday: boolean;
  isSpecial24: boolean;
}

/**
 * Obtiene todas las 24 puertas con su estado calculado
 * basándose en la fecha actual en zona de América/Bogotá.
 */
/**
 * Obtiene las puertas con fallback a mocks cuando Supabase no está configurado.
 */
function getMockDoorsWithFallback(): DoorWithStatus[] {
  const now = new Date();
  const bogotaTime = new Date(
    now.toLocaleString("en-CA", { timeZone: "America/Bogota" })
  );
  const currentDay = parseInt(
    bogotaTime.toLocaleDateString("en-CA"),
    10
  );

  return mockDoors.map((door: any) => {
    let status: "locked" | "today" | "opened" = "locked";
    if (door.day < currentDay) {
      status = "opened";
    } else if (door.day === currentDay) {
      status = "today";
    } else {
      status = "locked";
    }

    return {
      ...door,
      status,
      isToday: door.day === currentDay,
      isSpecial24: door.day === 24,
    } as DoorWithStatus;
  });
}

// Timeout de 3000 ms para llamadas Supabase
// Si la consulta tarda más, falla inmediatamente al fallback de mocks
const supabaseTimeout = (promise: Promise<any>, timeoutMs = 3000) => {
  const timeoutPromise = new Promise<never>((_, reject) => {
    setTimeout(() => reject(new Error(`Supabase timeout after ${timeoutMs}ms`)), timeoutMs);
  });

  return Promise.race([promise, timeoutPromise]);
};

export async function getAllDoorsWithStatus(): Promise<DoorWithStatus[]> {
  if (hasSupabaseConfig) {
    try {
      const result = await supabaseTimeout(getDoorsWithStatus(), 3000);
      const { doors, error } = result;

      if (error) {
        console.warn("Supabase error, falling back to mocks:", error);
        return getMockDoorsWithFallback();
      }

      return doors as DoorWithStatus[];
    } catch (err) {
      console.warn("Supabase timeout or error, falling back to mocks:", err);
      return getMockDoorsWithFallback();
    }
  }

  // Fallback a mocks
  return getMockDoorsWithFallback();
}

/**
 * Obtiene una puerta específica por número de día con su estado.
 * @param day Número del día (1-24)
 */
export async function getDoorByDayService(day: number): Promise<{
  door: DoorWithStatus | null;
  error: Error | null;
}> {
  if (hasSupabaseConfig) {
    try {
      const result = await supabaseTimeout(getDoorByDay(day), 3000);
      const { door, error } = result;

      if (error) {
        return { door: null, error: error instanceof Error ? error : new Error(error?.message || "Error desconocido") };
      }

      return { door: door as DoorWithStatus, error: null };
    } catch (err) {
      console.warn("Supabase timeout or error for door", day, ":", err);
      // Fallback a mock
      const mockDoor = mockDoors.find((d: { day: number }) => d.day === day);
      if (mockDoor) {
        const now = new Date();
        const bogotaTime = new Date(
          now.toLocaleString("en-CA", { timeZone: "America/Bogota" })
        );
        const currentDay = parseInt(
          bogotaTime.toLocaleDateString("en-CA"),
          10
        );

        let status: "locked" | "today" | "opened" = "locked";
        let isToday = false;

        if (day < currentDay) {
          status = "opened";
        } else if (day === currentDay) {
          status = "today";
          isToday = true;
        } else {
          status = "locked";
        }

        return { door: { ...mockDoor, status, isToday } as DoorWithStatus, error: null };
      }

      return { door: null, error: new Error("Puerta no encontrada") };
    }
  }

  // Fallback a mock
  const mockDoor = mockDoors.find((d: { day: number }) => d.day === day);
  if (mockDoor) {
    const now = new Date();
    const bogotaTime = new Date(
      now.toLocaleString("en-CA", { timeZone: "America/Bogota" })
    );
    const currentDay = parseInt(
      bogotaTime.toLocaleDateString("en-CA"),
      10
    );

    let status: "locked" | "today" | "opened" = "locked";
    let isToday = false;

    if (day < currentDay) {
      status = "opened";
    } else if (day === currentDay) {
      status = "today";
      isToday = true;
    } else {
      status = "locked";
    }

    return { door: { ...mockDoor, status, isToday } as DoorWithStatus, error: null };
  }

  return { door: null, error: new Error("Puerta no encontrada") };
}

/**
 * Actualiza el estado de una puerta (usado cuando Juliana la abre).
 * Solo funciona si Supabase está configurado.
 */
export async function updateDoorStatus(
  day: number,
  status: "locked" | "today" | "opened"
): Promise<{ success: boolean; error: Error | null }> {
  if (!hasSupabaseConfig) {
    // En modo mock, solo actualizamos localStorage del lado cliente
    // y retornamos éxito (la UI manejará el estado local)
    if (typeof window !== "undefined") {
      try {
        const existing = JSON.parse(
          localStorage.getItem(`door_${day}_state`) || "{\"status\":\"locked\"}"
        );
        localStorage.setItem(
          `door_${day}_state`,
          JSON.stringify({ ...existing, status, openedAt: new Date().toISOString() })
        );
        return { success: true, error: null };
      } catch (e) {
        const error = e instanceof Error ? e : new Error(String(e));
        return { success: false, error };
      }
    }
    return { success: false, error: new Error("No window object") };
  }

  // Modo Supabase: actualizar en la BD
  try {
    const result = await supabaseTimeout(upsertDoor({
      day,
      title: "", // Título no cambia normalmente
      photo_url: "",
      caption: "",
      text: "",
      status,
      is_special_24: false,
    }), 3000);

    if (result.error) {
      const err = result.error instanceof Error ? result.error : new Error(
        typeof result.error === "string" ? result.error : "Error desconocido"
      );
      // Also update localStorage with failed status for consistency
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem(
            `door_${day}_state`,
            JSON.stringify({ status, openedAt: new Date().toISOString() })
          );
        } catch {}
      }
      return { success: false, error: err };
    }

    // Also update localStorage for consistency instantánea
    if (typeof window !== "undefined") {
      localStorage.setItem(
        `door_${day}_state`,
        JSON.stringify({ status, openedAt: new Date().toISOString() })
      );
    }

    return { success: true, error: null };
  } catch (err) {
    console.warn("Supabase timeout or error updating door", day, ":", err);
    // Fallback: actualizar localStorage aunque fallen Supabase
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(
          `door_${day}_state`,
          JSON.stringify({ status, openedAt: new Date().toISOString() })
        );
      } catch {}
    }
    return { success: true, error: null }; // Mock mode: treat as success so UI updates
  }
}

/**
 * Obtiene el estado guardado en localStorage para una puerta.
 * Útil para restaurar el estado al recargar la página.
 */
export function getSavedDoorState(day: number): {
  status: "locked" | "today" | "opened";
  openedAt?: string;
} | null {
  if (typeof window === "undefined") return null;

  try {
    const saved = localStorage.getItem(`door_${day}_state`);
    if (!saved) return null;

    return JSON.parse(saved);
  } catch (e) {
    return null;
  }
}

/**
 * Verifica si el modo de vista previa está activo (para desarrollador).
 * Valida contra el secreto PREVIEW_SECRET.
 */
export function isPreviewMode(secret?: string): boolean {
  const previewSecret = process.env.PREVIEW_SECRET;
  if (!previewSecret) return false;
  return secret === previewSecret;
}

/**
 * Obtiene todas las puertas con el estado que tendrían si la fecha
 * fuera la especificada (útil para testing).
 */
export async function getDoorsForDate(
  targetDate: string // formato "YYYY-MM-DD"
): Promise<DoorWithStatus[]> {
  const now = new Date();
  const target = new Date(targetDate);

  // Simular la fecha objetivo
  const mockDoorsCopy = [...mockDoors];

  return mockDoorsCopy.map((door: any) => {
    let status: "locked" | "today" | "opened" = "locked";
    let isToday = false;

    if (door.day < target.getDate()) {
      status = "opened";
    } else if (door.day === target.getDate()) {
      status = "today";
      isToday = true;
    } else {
      status = "locked";
    }

    return {
      ...door,
      status,
      isToday,
    } as DoorWithStatus;
  });
}