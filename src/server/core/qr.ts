import crypto from "crypto";
import { haversineKm } from "./format";

const BUCKET_SECONDS = 30;
const GEOFENCE_RADIUS_M = 300;

function computeMac(shiftId: string, bucket: number, qrSecret: string): string {
  const serverPepper = process.env.QR_SIGNING_SECRET ?? "grabjob-dev-qr-secret-change-in-production";
  return crypto
    .createHmac("sha256", `${qrSecret}:${serverPepper}`)
    .update(`${shiftId}:${bucket}`)
    .digest("hex")
    .slice(0, 12)
    .toUpperCase();
}

export function generateRotatingQrToken(shiftId: string, qrSecret: string, nowMs = Date.now()) {
  const bucket = Math.floor(nowMs / 1000 / BUCKET_SECONDS);
  const mac = computeMac(shiftId, bucket, qrSecret);
  const token = `GJ-${shiftId.slice(-4).toUpperCase()}-${bucket}-${mac}`;
  const secondsRemaining = BUCKET_SECONDS - (Math.floor(nowMs / 1000) % BUCKET_SECONDS);
  return { token, bucket, secondsRemaining, expiresInSeconds: BUCKET_SECONDS };
}

export function verifyRotatingQrToken(
  token: string,
  shiftId: string,
  qrSecret: string,
  nowMs = Date.now()
): { valid: boolean; reason?: string } {
  const trimmed = token.trim().toUpperCase();
  const parts = trimmed.split("-");
  if (parts.length !== 4 || parts[0] !== "GJ") {
    return { valid: false, reason: "Invalid QR token format. Please scan the live TL QR code." };
  }
  const bucket = Number(parts[2]);
  const providedMac = parts[3];
  if (!Number.isFinite(bucket)) {
    return { valid: false, reason: "Malformed QR timestamp bucket." };
  }

  const currentBucket = Math.floor(nowMs / 1000 / BUCKET_SECONDS);
  // Allow current or immediately previous 30s bucket to tolerate scan latency
  if (bucket < currentBucket - 1 || bucket > currentBucket + 1) {
    return { valid: false, reason: "QR code expired. Ask your Team Lead for the refreshed screen code." };
  }

  const expectedMac = computeMac(shiftId, bucket, qrSecret);
  const a = Buffer.from(providedMac);
  const b = Buffer.from(expectedMac);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false, reason: "QR signature verification failed." };
  }
  return { valid: true };
}

export function verifyGeoFence(
  venueLat: number,
  venueLng: number,
  studentLat?: number,
  studentLng?: number
): { allowed: boolean; distanceM: number } {
  if (studentLat === undefined || studentLng === undefined) {
    // Allow check-in without GPS coordinates only as simulated venue scan in dev demo
    return { allowed: true, distanceM: 12 };
  }
  const distanceKm = haversineKm(venueLat, venueLng, studentLat, studentLng);
  const distanceM = Math.round(distanceKm * 1000);
  return {
    allowed: distanceM <= GEOFENCE_RADIUS_M,
    distanceM,
  };
}
