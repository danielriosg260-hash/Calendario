import "server-only";

import { performance } from "node:perf_hooks";

const OFFICIAL_TIME_URLS = [
  "https://horalegal.inm.gov.co/hora.php",
  "https://horalegalnueva.inm.gov.co/hora.php",
];
const CACHE_TTL_MS = 30_000;
const MAX_STALE_MS = 5 * 60_000;
const REQUEST_TIMEOUT_MS = 2_000;

type OfficialTimeCache = {
  epochMs: number;
  receivedAt: number;
};

let lastOfficialTime: OfficialTimeCache | null = null;

export class OfficialTimeUnavailableError extends Error {
  constructor() {
    super("No fue posible confirmar la hora legal de Colombia");
    this.name = "OfficialTimeUnavailableError";
  }
}

async function fetchOfficialTimestamp(url: string): Promise<number> {
  const response = await fetch(url, {
    cache: "no-store",
    headers: { "Cache-Control": "no-cache", Pragma: "no-cache" },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Hora legal respondió ${response.status}`);

  const body = (await response.text()).trim();
  const match = /^(\d{4})-(\d{2})-(\d{2}),\s*(\d{2}):(\d{2}):(\d{2})$/.exec(body);
  if (!match) throw new Error("Formato de hora legal inesperado");

  const [, yearText, monthText, dayText, hourText, minuteText, secondText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const second = Number(secondText);
  const checkDate = new Date(Date.UTC(year, month - 1, day));

  if (
    checkDate.getUTCFullYear() !== year ||
    checkDate.getUTCMonth() !== month - 1 ||
    checkDate.getUTCDate() !== day ||
    hour > 23 ||
    minute > 59 ||
    second > 60
  ) {
    throw new Error("Fecha de hora legal inválida");
  }

  // La Hora Legal del INM ya está expresada en Colombia (UTC-5); convertirla a UTC.
  return Date.UTC(year, month - 1, day, hour + 5, minute, Math.min(second, 59));
}

export async function getOfficialBogotaTime(): Promise<Date> {
  const currentMonotonicTime = performance.now();
  if (lastOfficialTime) {
    const age = currentMonotonicTime - lastOfficialTime.receivedAt;
    if (age <= CACHE_TTL_MS) {
      return new Date(lastOfficialTime.epochMs + age);
    }
  }

  for (const url of OFFICIAL_TIME_URLS) {
    try {
      const epochMs = await fetchOfficialTimestamp(url);
      lastOfficialTime = { epochMs, receivedAt: performance.now() };
      return new Date(epochMs);
    } catch {
      // Intenta el espejo oficial antes de considerar el último dato en caché.
    }
  }

  if (lastOfficialTime) {
    const age = performance.now() - lastOfficialTime.receivedAt;
    if (age <= MAX_STALE_MS) {
      return new Date(lastOfficialTime.epochMs + age);
    }
  }

  throw new OfficialTimeUnavailableError();
}

export function getBogotaDateString(instant: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}
