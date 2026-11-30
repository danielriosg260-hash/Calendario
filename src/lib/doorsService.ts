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

import { getDoorsWithStatus, getDoorByDay } from "./supabase";
import { mockDoors } from "../data/mockDoors";
import { getOfficialBogotaTime } from "./officialBogotaTime";

// Verificar si Supabase está configurado
const hasSupabaseConfig =
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
  process.env.SUPABASE_SERVICE_ROLE_KEY;

function getBogotaDateParts(instant: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(instant);
  return Object.fromEntries(parts.map((part) => [part.type, Number(part.value)]));
}

function getDoorStatus(day: number, officialNow: Date): "locked" | "today" | "opened" {
  const { month, day: today } = getBogotaDateParts(officialNow);
  if (month < 12) return "locked";
  if (month > 12) return "opened";
  if (day < today) return "opened";
  if (day === today) return "today";
  return "locked";
}

function normalizeDoor(value: unknown, officialNow: Date): DoorWithStatus {
  const door = value as Record<string, unknown>;
  const day = Number(door.day);
  const status = getDoorStatus(day, officialNow);
  const extraPhotos = door.extraPhotos ?? door.extra_photos;
  return {
    day,
    title: String(door.title ?? ""),
    photoUrl: String(door.photoUrl ?? door.photo_url ?? door.imageUrl ?? door.image_url ?? ""),
    extraPhotos: Array.isArray(extraPhotos)
      ? extraPhotos.filter((photo): photo is string => typeof photo === "string")
      : [],
    caption: String(door.caption ?? ""),
    phrase: String(door.phrase ?? door.quote ?? door.caption ?? ""),
    text: String(door.text ?? door.message ?? ""),
    isSpecial24: Boolean(door.isSpecial24 ?? door.is_special_24 ?? day === 24),
    status,
    isToday: status === "today",
    isOpened: false,
  };
}

// Tipo para la respuesta del servicio
export interface DoorWithStatus {
  day: number;
  title: string;
  photoUrl: string;
  extraPhotos?: string[];
  caption: string;
  phrase: string;
  text: string;
  status: "locked" | "today" | "opened";
  isToday: boolean;
  isSpecial24: boolean;
  isOpened: boolean;
}

/**
 * Obtiene todas las 24 puertas con su estado calculado
 * basándose en la fecha actual en zona de América/Bogotá.
 */
/**
 * Obtiene las puertas con fallback a mocks cuando Supabase no está configurado.
 */
function getMockDoorsWithFallback(officialNow: Date): DoorWithStatus[] {
  return mockDoors.map((door) => normalizeDoor(door, officialNow));
}

function mergeDoorsWithFallback(doors: unknown[], officialNow: Date): DoorWithStatus[] {
  const byDay = new Map(doors.map((door) => {
    const normalized = normalizeDoor(door, officialNow);
    return [normalized.day, normalized] as const;
  }));
  const mockByDay = new Map(mockDoors.map((door) => [door.day, door] as const));

  return Array.from({ length: 24 }, (_, index) => {
    const day = index + 1;
    const existingDoor = byDay.get(day);
    const fallbackDoor = mockByDay.get(day);
    return existingDoor ?? normalizeDoor(fallbackDoor, officialNow);
  });
}

// Timeout de 3000 ms para llamadas Supabase
// Si la consulta tarda más, falla inmediatamente al fallback de mocks
const supabaseTimeout = <T,>(promise: Promise<T>, timeoutMs = 3000): Promise<T> => {
  const timeoutPromise = new Promise<never>((_, reject) => {
    setTimeout(() => reject(new Error(`Supabase timeout after ${timeoutMs}ms`)), timeoutMs);
  });

  return Promise.race([promise, timeoutPromise]);
};

export async function getAllDoorsWithStatus(): Promise<DoorWithStatus[]> {
  const officialNow = await getOfficialBogotaTime();
  if (hasSupabaseConfig) {
    try {
      const result = await supabaseTimeout(getDoorsWithStatus(officialNow), 3000);
      const { doors, error } = result;

      if (error) {
        console.warn("Supabase error, falling back to mocks:", error);
        return getMockDoorsWithFallback(officialNow);
      }

      return mergeDoorsWithFallback(doors || [], officialNow);
    } catch (err) {
      console.warn("Supabase timeout or error, falling back to mocks:", err);
      return getMockDoorsWithFallback(officialNow);
    }
  }

  // Fallback a mocks
  return getMockDoorsWithFallback(officialNow);
}

/**
 * Obtiene una puerta específica por número de día con su estado.
 * @param day Número del día (1-24)
 */
export async function getDoorByDayService(day: number): Promise<{
  door: DoorWithStatus | null;
  error: Error | null;
}> {
  const officialNow = await getOfficialBogotaTime();
  if (hasSupabaseConfig) {
    try {
      const result = await supabaseTimeout(getDoorByDay(day, officialNow), 3000);
      const { door, error } = result;

      if (error) {
        return { door: null, error: error instanceof Error ? error : new Error(error?.message || "Error desconocido") };
      }

      return { door: door ? normalizeDoor(door, officialNow) : null, error: null };
    } catch (err) {
      console.warn("Supabase timeout or error for door", day, ":", err);
      // Fallback a mock
      const mockDoor = mockDoors.find((d: { day: number }) => d.day === day);
      if (mockDoor) {
        return { door: normalizeDoor(mockDoor, officialNow), error: null };
      }

      return { door: null, error: new Error("Puerta no encontrada") };
    }
  }

  // Fallback a mock
  const mockDoor = mockDoors.find((d: { day: number }) => d.day === day);
  if (mockDoor) {
    return { door: normalizeDoor(mockDoor, officialNow), error: null };
  }

  return { door: null, error: new Error("Puerta no encontrada") };
}

/**
 * Actualiza el estado de una puerta (usado cuando Juliana la abre).
 * Solo funciona si Supabase está configurado.
 */
export { getSavedDoorState, updateDoorStatus } from "./doorStorage";
/**
 * Obtiene todas las puertas con el estado que tendrían si la fecha
 * fuera la especificada (útil para testing).
 */
export async function getDoorsForDate(
  targetDate: string // formato "YYYY-MM-DD"
): Promise<DoorWithStatus[]> {
  const target = new Date(targetDate);

  // Simular la fecha objetivo
  const mockDoorsCopy = [...mockDoors];

  return mockDoorsCopy.map((door) => {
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
      phrase: door.phrase ?? door.caption,
      status,
      isToday,
      isOpened: false,
    } as DoorWithStatus;
  });
}
