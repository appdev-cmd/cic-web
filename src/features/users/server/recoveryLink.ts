import 'server-only';
import { randomBytes } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getServerEnv } from '@/server/config/env';

/**
 * Generates an unpredictable high-entropy password used only when provisioning
 * an account that requires the user to set their own password via email setup link.
 */
export function generateTemporaryRandomPassword(): string {
  return `${randomBytes(32).toString('base64url')}!Aa1`;
}

/**
 * Generates a first-party CIC recovery/setup URL backed by Supabase's hashed recovery token.
 * Never exposes Supabase's direct `/auth/v1/verify` domain in emails and avoids pre-consumption
 * by corporate email link scanners (token is verified only when the user submits the form).
 */
export async function generateCmsPasswordLink(
  admin: SupabaseClient,
  email: string,
  mode: 'reset' | 'setup'
): Promise<string> {
  const appUrl = getServerEnv().APP_URL;
  const { data, error } = await admin.auth.admin.generateLink({
    type: 'recovery',
    email,
    options: {
      redirectTo: `${appUrl}/cms/reset-password`,
    },
  });

  const hashedToken = data?.properties?.hashed_token;
  if (error || !hashedToken) {
    throw new Error(
      'Không thể khởi tạo liên kết thiết lập mật khẩu an toàn. Vui lòng thử lại sau.'
    );
  }

  const modeQuery = mode === 'setup' ? '&mode=setup' : '';
  return `${appUrl}/cms/reset-password?token_hash=${encodeURIComponent(hashedToken)}&type=recovery${modeQuery}`;
}
