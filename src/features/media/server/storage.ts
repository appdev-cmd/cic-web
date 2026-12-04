import 'server-only';
import { createSupabaseAdminClient } from '@/server/supabase/admin';
import { MEDIA_BUCKET } from '../constants';

const MAX_SIGNED_URL_CACHE_ENTRIES = 1000;

declare global {
  var __cicMediaSignedUrlCache: Map<string, { url: string; expiresAt: number }> | undefined;
}

const signedUrlCache =
  globalThis.__cicMediaSignedUrlCache ?? (globalThis.__cicMediaSignedUrlCache = new Map());

export async function createMediaSignedUrls(paths: string[], expiresIn = 3600) {
  const unique = [...new Set(paths.filter(Boolean))];
  if (!unique.length) return new Map<string, string>();

  const now = Date.now();
  const result = new Map<string, string>();
  const missing: string[] = [];

  for (const path of unique) {
    const cached = signedUrlCache.get(path);
    if (cached && cached.expiresAt > now) {
      result.set(path, cached.url);
    } else {
      missing.push(path);
    }
  }

  if (missing.length > 0) {
    const { data, error } = await createSupabaseAdminClient()
      .storage.from(MEDIA_BUCKET)
      .createSignedUrls(missing, expiresIn);
    if (error) throw new Error('Không thể tạo liên kết Media an toàn.');

    // Cache signed URLs for at most half their expiry or 10 minutes (whichever is shorter)
    const cacheTtlMs = Math.min(Math.max(expiresIn * 500, 30_000), 600_000);
    const expiresAt = now + cacheTtlMs;

    missing.forEach((path, index) => {
      const signedUrl = data[index]?.signedUrl ?? '';
      result.set(path, signedUrl);
      if (signedUrl) {
        if (signedUrlCache.size >= MAX_SIGNED_URL_CACHE_ENTRIES && !signedUrlCache.has(path)) {
          const oldest = signedUrlCache.keys().next().value;
          if (oldest !== undefined) signedUrlCache.delete(oldest);
        }
        signedUrlCache.set(path, { url: signedUrl, expiresAt });
      }
    });
  }

  return result;
}

export async function removeMediaObjects(paths: string[]) {
  const unique = [...new Set(paths.filter(Boolean))];
  if (!unique.length) return;
  for (const path of unique) {
    signedUrlCache.delete(path);
  }
  const { error } = await createSupabaseAdminClient().storage.from(MEDIA_BUCKET).remove(unique);
  if (error) throw new Error('Không thể xóa tệp Media khỏi kho lưu trữ.');
}
