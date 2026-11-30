import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

export const PREVIEW_COOKIE_NAME = "advent_preview";
const SESSION_SECONDS = 60 * 60;

function getPreviewSecret() {
  return process.env.PREVIEW_SECRET;
}

function sign(expiresAt: string, secret: string) {
  return createHmac("sha256", secret).update(`advent-preview:${expiresAt}`).digest("base64url");
}

function safeEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

export function validatePreviewSecret(candidate: unknown) {
  const secret = getPreviewSecret();
  if (!secret || typeof candidate !== "string") return false;
  return safeEqual(candidate, secret);
}

export function createPreviewSession() {
  const secret = getPreviewSecret();
  if (!secret) return null;
  const expiresAt = String(Math.floor(Date.now() / 1000) + SESSION_SECONDS);
  return { value: `${expiresAt}.${sign(expiresAt, secret)}`, maxAge: SESSION_SECONDS };
}

export function isValidPreviewSession(value: string | undefined) {
  const secret = getPreviewSecret();
  if (!secret || !value) return false;
  const [expiresAt, signature, extra] = value.split(".");
  if (!expiresAt || !signature || extra !== undefined || !/^\d+$/.test(expiresAt)) return false;
  if (Number(expiresAt) <= Math.floor(Date.now() / 1000)) return false;
  return safeEqual(signature, sign(expiresAt, secret));
}
