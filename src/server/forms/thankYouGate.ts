import 'server-only';
import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import type { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentCmsPrincipal } from '@/server/auth/guards';

export const THANK_YOU_COOKIE_NAME = 'cic_thank_you';
export const THANK_YOU_TOKEN_VERSION = 'v1';
export const THANK_YOU_TTL_SECONDS = 600;

const HKDF_SALT = Buffer.from('cic-web:thank-you-cookie:salt:v1', 'utf8');
const HKDF_INFO = Buffer.from('cic-web:thank-you-cookie:hmac-sha256:v1', 'utf8');

const leadTypeSchema = z.enum([
  'consultation',
  'contact',
  'quote',
  'download',
  'newsletter',
  'event',
]);

export type ThankYouLeadType = z.infer<typeof leadTypeSchema>;

const thankYouTokenPayloadSchema = z.object({
  v: z.literal(1),
  requestId: z.string().min(1).max(120),
  referenceCode: z.string().min(1).max(60),
  formId: z.string().min(1).max(120),
  formName: z.string().min(1).max(200),
  leadType: leadTypeSchema,
  locale: z.enum(['vi', 'en']),
  productId: z.string().max(80).optional(),
  productName: z.string().max(200).optional(),
  selectedDocument: z.string().max(200).optional(),
  customMessage: z.string().max(500).optional(),
  iat: z.number().int().positive(),
  exp: z.number().int().positive(),
});

export type ThankYouTokenPayload = z.infer<typeof thankYouTokenPayloadSchema>;
export type IssueThankYouInput = Omit<ThankYouTokenPayload, 'v' | 'iat' | 'exp'>;

export interface ResolvedThankYouAccess {
  mode: 'verified' | 'preview';
  payload: ThankYouTokenPayload;
}

function resolveSigningSecretMaterial(): string | null {
  const candidates = [
    process.env.THANK_YOU_TOKEN_SECRET?.trim(),
    process.env.INTEGRATIONS_ENCRYPTION_KEY?.trim(),
    process.env.SETTINGS_ENCRYPTION_KEY?.trim(),
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim(),
    process.env.DATABASE_URL?.trim(),
  ];

  for (const candidate of candidates) {
    if (candidate) return candidate;
  }

  return null;
}

function deriveHmacKey(): Buffer | null {
  const secret = resolveSigningSecretMaterial();
  if (!secret) return null;

  const rawKey = crypto.hkdfSync(
    'sha256',
    Buffer.from(secret, 'utf8'),
    HKDF_SALT,
    HKDF_INFO,
    32
  );
  return Buffer.from(rawKey);
}

function truncateOptional(value: string | undefined, maxLength: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, maxLength);
}

function sanitizeIssueInput(input: IssueThankYouInput, nowMs: number): ThankYouTokenPayload {
  const iat = Math.floor(nowMs / 1000);
  return {
    v: 1,
    requestId: input.requestId.trim().slice(0, 120) || 'req',
    referenceCode: input.referenceCode.trim().slice(0, 60) || 'YC-0',
    formId: input.formId.trim().slice(0, 120) || 'website_form',
    formName: input.formName.trim().slice(0, 200) || 'Website Form',
    leadType: input.leadType,
    locale: input.locale,
    ...(truncateOptional(input.productId, 80) ? { productId: truncateOptional(input.productId, 80) } : {}),
    ...(truncateOptional(input.productName, 200) ? { productName: truncateOptional(input.productName, 200) } : {}),
    ...(truncateOptional(input.selectedDocument, 200)
      ? { selectedDocument: truncateOptional(input.selectedDocument, 200) }
      : {}),
    ...(truncateOptional(input.customMessage, 400) ? { customMessage: truncateOptional(input.customMessage, 400) } : {}),
    iat,
    exp: iat + THANK_YOU_TTL_SECONDS,
  };
}

/**
 * Creates an HMAC-SHA256 signed token (`v1.<payloadBase64Url>.<sigBase64Url>`)
 * authorizing access to the Thank-You page after a verified form submission.
 */
export function createThankYouToken(input: IssueThankYouInput, nowMs = Date.now()): string | null {
  const key = deriveHmacKey();
  if (!key) return null;

  const payload = sanitizeIssueInput(input, nowMs);
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signingInput = `${THANK_YOU_TOKEN_VERSION}.${encodedPayload}`;
  const signature = crypto.createHmac('sha256', key).update(signingInput, 'utf8').digest('base64url');

  return `${signingInput}.${signature}`;
}

/**
 * Verifies signature integrity, schema, and expiration of a `cic_thank_you` token.
 * Fails closed and returns null on any mismatch, tampering, or expiration.
 */
export function verifyThankYouToken(
  rawToken: string | undefined | null,
  nowMs = Date.now()
): ThankYouTokenPayload | null {
  if (!rawToken || typeof rawToken !== 'string') return null;

  const parts = rawToken.trim().split('.');
  if (parts.length !== 3 || parts[0] !== THANK_YOU_TOKEN_VERSION) {
    return null;
  }

  const encodedPayload = parts[1];
  const providedSig = parts[2];
  if (!encodedPayload || !providedSig) return null;

  const key = deriveHmacKey();
  if (!key) return null;

  try {
    const signingInput = `${THANK_YOU_TOKEN_VERSION}.${encodedPayload}`;
    const expectedSigBuf = crypto.createHmac('sha256', key).update(signingInput, 'utf8').digest();
    const providedSigBuf = Buffer.from(providedSig, 'base64url');

    if (providedSigBuf.length !== expectedSigBuf.length) {
      return null;
    }
    if (!crypto.timingSafeEqual(providedSigBuf, expectedSigBuf)) {
      return null;
    }

    const decodedJson = Buffer.from(encodedPayload, 'base64url').toString('utf8');
    const parsedRaw: unknown = JSON.parse(decodedJson);
    const validated = thankYouTokenPayloadSchema.safeParse(parsedRaw);
    if (!validated.success) {
      return null;
    }

    const payload = validated.data;
    const nowSec = Math.floor(nowMs / 1000);
    if (nowSec > payload.exp || payload.iat > nowSec + 60) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

export function getThankYouCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: THANK_YOU_TTL_SECONDS,
  };
}

/**
 * Attaches the signed `cic_thank_you` cookie to the current Server Action response.
 * Never throws so an unexpected non-request context will not block submission persistence.
 */
export async function issueThankYouCookie(input: IssueThankYouInput): Promise<void> {
  const token = createThankYouToken(input);
  if (!token) {
    console.warn('[thankYouGate] Signing key unavailable; skipping thank-you cookie issuance.');
    return;
  }

  try {
    const cookieStore = await cookies();
    cookieStore.set(THANK_YOU_COOKIE_NAME, token, getThankYouCookieOptions());
  } catch (err) {
    console.warn('[thankYouGate] Unable to set thank-you cookie:', err);
  }
}

/**
 * Attaches the signed `cic_thank_you` cookie directly on a NextResponse (for Route Handlers).
 */
export function setThankYouCookieOnResponse(response: NextResponse, input: IssueThankYouInput): void {
  const token = createThankYouToken(input);
  if (!token) {
    console.warn('[thankYouGate] Signing key unavailable; skipping thank-you cookie issuance.');
    return;
  }
  response.cookies.set(THANK_YOU_COOKIE_NAME, token, getThankYouCookieOptions());
}

/**
 * Returns the verified `cic_thank_you` cookie payload from the current request cookies, or null.
 */
export async function getVerifiedThankYouPayloadFromCookies(): Promise<ThankYouTokenPayload | null> {
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(THANK_YOU_COOKIE_NAME)?.value;
    return verifyThankYouToken(rawToken);
  } catch {
    return null;
  }
}

/**
 * Verifies that the current request carries a signed `cic_thank_you` download cookie
 * authorizing downloads for the specified `productId`.
 */
export async function verifyProductDownloadCookie(
  productId: number
): Promise<ThankYouTokenPayload | null> {
  if (!Number.isInteger(productId) || productId <= 0) return null;
  const payload = await getVerifiedThankYouPayloadFromCookies();
  if (!payload || payload.leadType !== 'download') return null;
  const authorizedProductId = Number(payload.productId);
  if (!Number.isInteger(authorizedProductId) || authorizedProductId !== productId) {
    return null;
  }
  return payload;
}

export async function isProductDownloadAuthorized(productId: number): Promise<boolean> {
  const payload = await verifyProductDownloadCookie(productId);
  return Boolean(payload);
}

/**
 * Resolves whether the incoming request is authorized to view `/thank-you` or `/en/thank-you`.
 * Allows either a valid server-signed submission cookie, or an authenticated CMS admin with `?preview=1`.
 */
export async function resolveThankYouAccess(
  locale: 'vi' | 'en',
  isPreviewRequested: boolean
): Promise<ResolvedThankYouAccess | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(THANK_YOU_COOKIE_NAME)?.value;
  const verifiedPayload = verifyThankYouToken(rawToken);

  if (verifiedPayload) {
    return {
      mode: 'verified',
      payload: verifiedPayload,
    };
  }

  if (isPreviewRequested) {
    try {
      await getCurrentCmsPrincipal();
      const nowSec = Math.floor(Date.now() / 1000);
      return {
        mode: 'preview',
        payload: {
          v: 1,
          requestId: 'preview',
          referenceCode: 'YC-PREVIEW-001',
          formId: 'cms_preview',
          formName: locale === 'en' ? 'Consultation Request (Preview)' : 'Đăng ký tư vấn (Xem trước)',
          leadType: 'consultation',
          locale,
          iat: nowSec,
          exp: nowSec + THANK_YOU_TTL_SECONDS,
        },
      };
    } catch {
      return null;
    }
  }

  return null;
}
