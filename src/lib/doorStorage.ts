export type SavedDoorState = {
  status: "locked" | "today" | "opened";
  openedAt?: string;
};

const storageKey = (day: number) => `door_${day}_state`;

export function getSavedDoorState(day: number): SavedDoorState | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(storageKey(day));
    if (!raw) return null;

    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object" || !("status" in value)) return null;
    const status = value.status;
    if (status !== "locked" && status !== "today" && status !== "opened") return null;
    const openedAt = "openedAt" in value && typeof value.openedAt === "string" ? value.openedAt : undefined;
    return { status, openedAt };
  } catch {
    return null;
  }
}

export async function updateDoorStatus(
  day: number,
  status: SavedDoorState["status"]
): Promise<{ success: boolean; error: Error | null }> {
  if (typeof window === "undefined") {
    return { success: false, error: new Error("No window object") };
  }

  try {
    window.localStorage.setItem(
      storageKey(day),
      JSON.stringify({ status, openedAt: new Date().toISOString() })
    );
    return { success: true, error: null };
  } catch (cause) {
    return {
      success: false,
      error: cause instanceof Error ? cause : new Error(String(cause)),
    };
  }
}
