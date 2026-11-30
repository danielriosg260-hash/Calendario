import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { mockDoors } from "../data/mockDoors";

/**
 * Supabase client configuration.
 * 
 * Se usa el Service Role Key en el servidor solo (Node.js/env server).
 * El cliente del navegador debe usar anon key en NEXT_PUBLIC_SUPABASE_URL.
 * 
 * Mientras no se configuren las variables de entorno, este módulo hace
 * fallback automático a los datos mock para no romper el desarrollo.
 */

// Para el cliente del navegador (Next.js App Router)
export const createClient = () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (url && anonKey) {
    return createSupabaseClient(url, anonKey);
  }

  // Fallback: retornar null para indicar que usaremos mocks
  return null;
};

// Para el servidor (Node.js, rutas API, server components)
// Usamos el Service Role Key para operaciones privilegiadas
export const createServerClient = () => {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (url && serviceKey) {
    return createSupabaseClient(url, serviceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }

  // Retornar null para indicar fallback a mocks
  return null;
};

// Tipado para una puerta del calendario
export interface Door {
  day: number;
  title: string;
  photo_url: string;
  extra_photos?: string[];
  caption: string;
  phrase?: string;
  quote?: string;
  text: string;
  status: "locked" | "today" | "opened";
  is_special_24: boolean;
}

function getBogotaStatus(day: number, officialNow: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Bogota",
    month: "numeric",
    day: "numeric",
  }).formatToParts(officialNow);
  const month = Number(parts.find((part) => part.type === "month")?.value ?? 0);
  const today = Number(parts.find((part) => part.type === "day")?.value ?? 0);

  if (month < 12) return { status: "locked" as const, isToday: false };
  if (month > 12 || day < today) return { status: "opened" as const, isToday: false };
  if (day === today) return { status: "today" as const, isToday: true };
  return { status: "locked" as const, isToday: false };
}

// Obtener todas las puertas con su estado actual
export async function getDoorsWithStatus(officialNow: Date) {
  const serverSupa = createServerClient();

  if (serverSupa) {
    try {
      const { data, error } = await serverSupa
        .from("advent_doors")
        .select("*")
        .order("day", { ascending: true });

      if (error && error.code !== "PGRST116") {
        console.error("Error fetching doors from Supabase:", error);
        return getMockDoorsWithStatus(officialNow);
      }

      const rows = (data ?? []) as unknown as Record<string, unknown>[];
      const doors = rows.map((door) => ({
        ...door,
        ...getBogotaStatus(Number(door.day), officialNow),
      }));

      return { doors, error: null };
    } catch (err) {
      console.error("Supabase error, falling back to mocks:", err);
      return getMockDoorsWithStatus(officialNow);
    }
  }

  // Fallback automático a mocks
  return getMockDoorsWithStatus(officialNow);
}

// Obtener una puerta específica por día
export async function getDoorByDay(day: number, officialNow: Date) {
  const serverSupa = createServerClient();

  if (serverSupa) {
    try {
      const { data, error } = await serverSupa
        .from("advent_doors")
        .select("*")
        .eq("day", day)
        .single();

      if (error) {
        // Día no encontrado en la BD, retornar dato mock
        const mockDoor = mockDoors.find((d: { day: number }) => d.day === day);
        if (mockDoor) {
          return { door: { ...mockDoor, ...getBogotaStatus(day, officialNow) }, error: null };
        }
        return { door: null, error: { message: "Puerta no encontrada" } };
      }

      const row = data as unknown as Record<string, unknown>;
      return { door: { ...row, ...getBogotaStatus(day, officialNow) }, error: null };
    } catch (err) {
      console.error("Supabase error fetching door:", err);
      const mockDoor = mockDoors.find((d: { day: number }) => d.day === day);
      if (mockDoor) {
        return { door: { ...mockDoor, ...getBogotaStatus(day, officialNow) }, error: null };
      }
      return { door: null, error: { message: "Error al obtener puerta" } };
    }
  }

  // Fallback a mock
  const mockDoor = mockDoors.find((d: { day: number }) => d.day === day);
  if (mockDoor) {
    return { door: { ...mockDoor, ...getBogotaStatus(day, officialNow) }, error: null };
  }
  return { door: null, error: { message: "Puerta no encontrada" } };
}

// Insertar/actualizar una puerta (solo admin/creator)
export async function upsertDoor(door: {
  day: number;
  title: string;
  photo_url: string;
  extra_photos?: string[];
  caption: string;
  text: string;
  status: "locked" | "today" | "opened";
  is_special_24: boolean;
}) {
  const serverSupa = createServerClient();

  if (serverSupa) {
    try {
      const { error } = await serverSupa
        .from("advent_doors")
        .upsert([{
          day: door.day,
          title: door.title,
          photo_url: door.photo_url,
          extra_photos: door.extra_photos,
          caption: door.caption,
          text: door.text,
          status: door.status,
          is_special_24: door.is_special_24,
        }]);

      if (error) throw error;
      return { success: true, error: null };
    } catch (err) {
      console.error("Error upserting door:", err);
      return { success: false, error: err };
    }
  }

  // Fallback: no hacer nada en mock mode, solo log
  console.log("Mock mode: door would be upserted", door);
  return { success: true, error: null };
}

// Obtener mocks con estado calculado
function getMockDoorsWithStatus(officialNow: Date) {
  const doors = mockDoors.map((door) => ({
    ...door,
    ...getBogotaStatus(door.day, officialNow),
  }));

  return { doors, error: null };
}

