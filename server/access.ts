// Server-side access control for the host Gemini key.
//
// Nothing the browser sends about itself (email, "granted" flags, query
// counters) is trusted. Instead:
//   1. The client sends its Firebase ID token as `Authorization: Bearer <token>`.
//   2. The server verifies the token signature against Google's public keys
//      (no firebase-admin or service account needed).
//   3. Host-key grants are read from /grants/{uid}, which only the admin can write.
//   4. Free trial queries are counted in /quota/{uid}. Firestore rules only let
//      that counter go up by exactly one, so a user cannot reset it.
// Firestore is called over REST with the user's own ID token, so the normal
// security rules apply to every read and write.
import crypto from 'node:crypto';
import type { Request } from 'express';
import firebaseConfig from '../firebase-applet-config.json';

export const OWNER_EMAIL = 'jonnyahlt@gmail.com';
export const FREE_QUERY_LIMIT = 10;
const GUEST_QUERY_LIMIT_PER_DAY = FREE_QUERY_LIMIT;
const GLOBAL_FREE_QUERIES_PER_DAY = 300;

const PROJECT_ID: string = firebaseConfig.projectId;
const DATABASE_ID: string = firebaseConfig.firestoreDatabaseId || '(default)';
const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/${encodeURIComponent(DATABASE_ID)}/documents`;
const CERTS_URL = 'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

export class AccessError extends Error {
  constructor(
    public code: 'FREE_QUERIES_EXHAUSTED' | 'GUEST_LIMIT' | 'DAILY_CAP',
    public userMessage: string,
  ) {
    super(code);
  }
}

export interface VerifiedUser {
  uid: string;
  email?: string;
  emailVerified: boolean;
  isAnonymous: boolean;
  idToken: string;
}

// ── ID token verification ─────────────────────────────────────

let certCache: { certs: Record<string, string>; expiresAt: number } | null = null;

async function getGoogleCerts(forceRefresh = false): Promise<Record<string, string>> {
  if (!forceRefresh && certCache && certCache.expiresAt > Date.now()) return certCache.certs;
  const res = await fetch(CERTS_URL);
  if (!res.ok) throw new Error(`Could not fetch Google signing certs (${res.status})`);
  const certs = (await res.json()) as Record<string, string>;
  const maxAge = Number(/max-age=(\d+)/.exec(res.headers.get('cache-control') || '')?.[1] || 3600);
  certCache = { certs, expiresAt: Date.now() + maxAge * 1000 };
  return certs;
}

function decodeJwtPart(part: string): any {
  return JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));
}

export async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedUser> {
  const parts = idToken.split('.');
  if (parts.length !== 3) throw new Error('Malformed token');
  const [headerB64, payloadB64, signatureB64] = parts;
  const header = decodeJwtPart(headerB64);
  const payload = decodeJwtPart(payloadB64);

  if (header.alg !== 'RS256' || typeof header.kid !== 'string') throw new Error('Unexpected token header');

  let cert = (await getGoogleCerts())[header.kid];
  if (!cert) cert = (await getGoogleCerts(true))[header.kid]; // keys rotate
  if (!cert) throw new Error('Unknown signing key');

  const signatureOk = crypto.verify(
    'sha256',
    Buffer.from(`${headerB64}.${payloadB64}`),
    crypto.createPublicKey(cert),
    Buffer.from(signatureB64, 'base64url'),
  );
  if (!signatureOk) throw new Error('Bad token signature');

  const now = Math.floor(Date.now() / 1000);
  const skew = 300;
  if (payload.aud !== PROJECT_ID) throw new Error('Wrong audience');
  if (payload.iss !== `https://securetoken.google.com/${PROJECT_ID}`) throw new Error('Wrong issuer');
  if (typeof payload.exp !== 'number' || payload.exp + skew < now) throw new Error('Token expired');
  if (typeof payload.iat !== 'number' || payload.iat - skew > now) throw new Error('Token issued in the future');
  if (typeof payload.sub !== 'string' || payload.sub.length === 0) throw new Error('Missing subject');

  return {
    uid: payload.sub,
    email: typeof payload.email === 'string' ? payload.email.toLowerCase() : undefined,
    emailVerified: payload.email_verified === true,
    isAnonymous: payload.firebase?.sign_in_provider === 'anonymous',
    idToken,
  };
}

export async function getVerifiedUser(req: Request): Promise<VerifiedUser | null> {
  const auth = req.headers['authorization'];
  if (typeof auth !== 'string' || !auth.startsWith('Bearer ')) return null;
  try {
    return await verifyFirebaseIdToken(auth.slice('Bearer '.length).trim());
  } catch (err) {
    console.warn('[access] Rejected ID token:', (err as Error).message);
    return null;
  }
}

export function isOwner(user: VerifiedUser | null): boolean {
  return !!user && user.emailVerified && user.email === OWNER_EMAIL;
}

// ── Firestore REST (runs under the user's own security rules) ─

interface FirestoreDoc {
  fields?: Record<string, any>;
  updateTime?: string;
}

async function firestoreGet(path: string, idToken: string): Promise<FirestoreDoc | null> {
  const res = await fetch(`${FIRESTORE_BASE}/${path}`, { headers: { Authorization: `Bearer ${idToken}` } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Firestore GET ${path} failed (${res.status})`);
  return (await res.json()) as FirestoreDoc;
}

async function firestorePatch(path: string, query: string, fields: Record<string, any>, idToken: string): Promise<Response> {
  return fetch(`${FIRESTORE_BASE}/${path}?${query}`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${idToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields }),
  });
}

async function hasHostGrant(user: VerifiedUser): Promise<boolean> {
  try {
    const doc = await firestoreGet(`grants/${user.uid}`, user.idToken);
    return doc?.fields?.hostAccess?.booleanValue === true;
  } catch (err) {
    console.warn('[access] Could not read grant:', (err as Error).message);
    return false;
  }
}

// In-memory fallbacks. They reset when the server restarts, which is fine:
// they only cap abuse, they are not the source of truth.
const memoryUserQuota = new Map<string, number>();
const guestUsage = new Map<string, { count: number; day: string }>();
let globalFree = { count: 0, day: '' };

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function assertGlobalFreeSlot() {
  const d = today();
  if (globalFree.day !== d) globalFree = { count: 0, day: d };
  if (globalFree.count >= GLOBAL_FREE_QUERIES_PER_DAY) {
    throw new AccessError(
      'DAILY_CAP',
      'Dagens gemensamma gratiskvot är slut. Lägg till din egen gratis Gemini API-nyckel i Inställningar för att fortsätta direkt.',
    );
  }
}

/** Counts one free query for a signed-in user. Returns how many remain. */
async function consumeUserFreeQuery(user: VerifiedUser): Promise<number> {
  for (let attempt = 0; attempt < 5; attempt++) {
    if (attempt > 0) await new Promise((r) => setTimeout(r, 30 + Math.random() * 120));
    let doc: FirestoreDoc | null;
    try {
      doc = await firestoreGet(`quota/${user.uid}`, user.idToken);
    } catch (err) {
      return consumeMemoryQuota(user.uid, err as Error);
    }
    const used = Number(doc?.fields?.used?.integerValue ?? 0);
    if (used >= FREE_QUERY_LIMIT) {
      throw new AccessError(
        'FREE_QUERIES_EXHAUSTED',
        `Du har förbrukat dina ${FREE_QUERY_LIMIT} kostnadsfria provfrågor. Lägg till din egen gratis Gemini API-nyckel i Inställningar för obegränsad användning!`,
      );
    }
    const query = doc
      ? `updateMask.fieldPaths=used&currentDocument.updateTime=${encodeURIComponent(doc.updateTime || '')}`
      : 'currentDocument.exists=false';
    const res = await firestorePatch(`quota/${user.uid}`, query, { used: { integerValue: String(used + 1) } }, user.idToken);
    if (res.ok) return FREE_QUERY_LIMIT - (used + 1);
    if (res.status === 400 || res.status === 409) continue; // concurrent request won the race, re-read
    return consumeMemoryQuota(user.uid, new Error(`Firestore PATCH quota failed (${res.status})`));
  }
  throw new Error('Kunde inte räkna provfrågan, försök igen.');
}

function consumeMemoryQuota(uid: string, cause: Error): number {
  // Used if the Firestore rules for /quota are not deployed yet.
  console.warn('[access] Falling back to in-memory quota:', cause.message);
  const used = memoryUserQuota.get(uid) ?? 0;
  if (used >= FREE_QUERY_LIMIT) {
    throw new AccessError(
      'FREE_QUERIES_EXHAUSTED',
      `Du har förbrukat dina ${FREE_QUERY_LIMIT} kostnadsfria provfrågor. Lägg till din egen gratis Gemini API-nyckel i Inställningar för obegränsad användning!`,
    );
  }
  memoryUserQuota.set(uid, used + 1);
  return FREE_QUERY_LIMIT - (used + 1);
}

function consumeGuestQuery(req: Request): number {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const d = today();
  const entry = guestUsage.get(ip);
  const count = entry && entry.day === d ? entry.count : 0;
  if (count >= GUEST_QUERY_LIMIT_PER_DAY) {
    throw new AccessError(
      'GUEST_LIMIT',
      'Gästläget har ett begränsat antal AI-frågor per dag. Skapa ett gratis konto eller lägg till din egen Gemini API-nyckel i Inställningar för att fortsätta.',
    );
  }
  guestUsage.set(ip, { count: count + 1, day: d });
  if (guestUsage.size > 10_000) guestUsage.clear();
  return GUEST_QUERY_LIMIT_PER_DAY - (count + 1);
}

// ── Access decision ───────────────────────────────────────────

export type HostAccess =
  | { keyType: 'USER'; apiKey: string }
  | { keyType: 'HOST_GRANTED'; user: VerifiedUser }
  | { keyType: 'FREE_TEST'; freeQueriesRemaining: number; user: VerifiedUser | null };

export async function resolveAccess(req: Request): Promise<HostAccess> {
  const bodyKey = typeof req.body?.userApiKey === 'string' ? req.body.userApiKey.trim() : '';
  const headerKey = typeof req.headers['x-gemini-key'] === 'string' ? (req.headers['x-gemini-key'] as string).trim() : '';
  const userKey = bodyKey.length > 10 ? bodyKey : headerKey.length > 10 ? headerKey : '';
  if (userKey) return { keyType: 'USER', apiKey: userKey };

  const user = await getVerifiedUser(req);

  if (user && (isOwner(user) || (await hasHostGrant(user)))) {
    return { keyType: 'HOST_GRANTED', user };
  }

  assertGlobalFreeSlot();
  if (user && !user.isAnonymous) {
    const remaining = await consumeUserFreeQuery(user);
    globalFree.count += 1;
    return { keyType: 'FREE_TEST', freeQueriesRemaining: remaining, user };
  }

  const remaining = consumeGuestQuery(req);
  globalFree.count += 1;
  return { keyType: 'FREE_TEST', freeQueriesRemaining: remaining, user: null };
}
