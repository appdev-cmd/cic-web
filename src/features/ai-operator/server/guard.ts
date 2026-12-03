import 'server-only';
import { requireCmsAccess, type CmsPrincipal } from '@/server/auth/guards';
import { checkRateLimit } from '@/server/auth/rate-limit';
import { AppError } from '@/server/errors';

const DEFAULT_ACTION_MAX_PER_MIN = 20;
const GLOBAL_AI_MAX_PER_MIN = 40;

/**
 * Authenticates the CMS actor and enforces per-user AI quota throttling
 * to protect paid LLM APIs against abuse from low-privilege accounts.
 */
export async function requireAiOperatorAccess(
  actionName: string,
  options?: { maxRequests?: number; windowSeconds?: number }
): Promise<CmsPrincipal> {
  const principal = await requireCmsAccess();
  const windowSeconds = options?.windowSeconds ?? 60;
  const maxRequests = options?.maxRequests ?? DEFAULT_ACTION_MAX_PER_MIN;

  const perAction = checkRateLimit(`ai:${actionName}:${principal.authUser.id}`, {
    maxRequests,
    windowSeconds,
  });
  if (!perAction.success) {
    throw new AppError(
      'Bạn đang sử dụng trợ lý AI quá nhanh. Vui lòng thử lại sau ít giây.',
      'RATE_LIMITED'
    );
  }

  const globalLimit = checkRateLimit(`ai:total:${principal.authUser.id}`, {
    maxRequests: GLOBAL_AI_MAX_PER_MIN,
    windowSeconds: 60,
  });
  if (!globalLimit.success) {
    throw new AppError(
      'Đã vượt giới hạn lượt gọi trợ lý AI trong phút này. Vui lòng đợi một lát.',
      'RATE_LIMITED'
    );
  }

  return principal;
}
