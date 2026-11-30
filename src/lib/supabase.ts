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
    // @ts-expect-type-error - cliente supabase standard
    const { createClient } = require("@supabase/supabase-js");
    return createClient(url, anonKey);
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
    const { createClient } = require("@supabase/supabase-js");
    return createClient(url, serviceKey, {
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
  text: string;
  status: "locked" | "today" | "opened";
  is_special_24: boolean;
}

// Obtener todas las puertas con su estado actual
export async function getDoorsWithStatus() {
  const serverSupa = createServerClient();

  if (serverSupa) {
    try {
      const { data, error } = await serverSupa
        .from("advent_doors")
        .select("*")
        .order("day", { ascending: true });

      if (error && error.code !== "PGRST116") {
        console.error("Error fetching doors from Supabase:", error);
        return getMockDoorsWithStatus();
      }

      // Calcular el estado basado en la fecha actual en America/Bogota
      const now = new Date();
      const bogotaTime = new Date(
        now.toLocaleString("en-CA", { timeZone: "America/Bogota" })
      );

      const currentDay = parseInt(
        bogotaTime.toLocaleDateString("en-CA"),
        10
      );

      const doors = (data || []).map((door: any) => {
        const dayNum = door.day;
        let status: "locked" | "today" | "opened" = "locked";
        let isToday = false;

        if (dayNum < currentDay) {
          status = "opened";
        } else if (dayNum === currentDay) {
          status = "today";
          isToday = true;
        } else {
          status = "locked";
        }

        return {
          ...door,
          status,
          isToday,
        };
      });

      return { doors, error: null };
    } catch (err) {
      console.error("Supabase error, falling back to mocks:", err);
      return getMockDoorsWithStatus();
    }
  }

  // Fallback automático a mocks
  return getMockDoorsWithStatus();
}

// Obtener una puerta específica por día
export async function getDoorByDay(day: number) {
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
          return { door: { ...mockDoor, status: "locked", isToday: false }, error: null };
        }
        return { door: null, error: { message: "Puerta no encontrada" } };
      }

      // Calcular estado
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

      return { door: { ...data, status, isToday }, error: null };
    } catch (err) {
      console.error("Supabase error fetching door:", err);
      const mockDoor = mockDoors.find((d: { day: number }) => d.day === day);
      if (mockDoor) {
        return { door: { ...mockDoor, status: "locked", isToday: false }, error: null };
      }
      return { door: null, error: { message: "Error al obtener puerta" } };
    }
  }

  // Fallback a mock
  const mockDoor = mockDoors.find((d: { day: number }) => d.day === day);
  if (mockDoor) {
    return { door: { ...mockDoor, status: "locked", isToday: false }, error: null };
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

// Datos mock por defecto (usados cuando no hay Supabase configurado)
const mockDoors = require("../data/mockDoors").mockDoors;

// Obtener mocks con estado calculado
function getMockDoorsWithStatus() {
  const now = new Date();
  const bogotaTime = new Date(
    now.toLocaleString("en-CA", { timeZone: "America/Bogota" })
  );
  const currentDay = parseInt(
    bogotaTime.toLocaleDateString("en-CA"),
    10
  );

  const doors = mockDoors.map((door: any) => {
    let status: "locked" | "today" | "opened" = "locked";
    let isToday = false;

    if (door.day < currentDay) {
      status = "opened";
    } else if (door.day === currentDay) {
      status = "today";
      isToday = true;
    } else {
      status = "locked";
    }

    return { ...door, status, isToday };
  });

  return { doors, error: null };
}