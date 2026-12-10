import Link from 'next/link';
import { AlertCircle, KeyRound, Mail } from 'lucide-react';
import { getPublicSystemSettings } from '@/features/system-settings/server/queries';
import { AuthSurface } from '@/shared/ui/application';
import { ResetPasswordForm } from './ResetPasswordForm';

export const metadata = {
  title: 'Thiết lập mật khẩu | CIC CMS',
  robots: { index: false, follow: false },
};

interface ResetPasswordSearchParams {
  token_hash?: string;
  type?: string;
  mode?: string;
}

export default async function CmsResetPasswordPage({
  searchParams,
}: Readonly<{ searchParams: Promise<ResetPasswordSearchParams> }>) {
  const [params, settings] = await Promise.all([searchParams, getPublicSystemSettings('vi')]);
  const logoUrl = (settings.values.logo || settings.values.logo_white || '').trim();
  const siteName = settings.values.site_name || 'CIC Technology';

  const tokenHash = params.token_hash?.trim() ?? '';
  const isRecoveryType = !params.type || params.type === 'recovery';
  const isSetupMode = params.mode === 'setup';
  const hasValidTokenParam = Boolean(tokenHash && isRecoveryType);

  const title = isSetupMode ? 'Thiết lập mật khẩu tài khoản' : 'Đặt lại mật khẩu mới';
  const description = isSetupMode
    ? 'Tạo mật khẩu cá nhân an toàn để kích hoạt và bắt đầu sử dụng hệ thống quản trị CIC.'
    : 'Nhập mật khẩu mới tối thiểu 8 ký tự cho tài khoản quản trị CIC của bạn.';

  return (
    <AuthSurface
      title={title}
      description={description}
      icon={<KeyRound aria-hidden="true" />}
      logoUrl={logoUrl}
      siteName={siteName}
    >
      {hasValidTokenParam ? (
        <ResetPasswordForm tokenHash={tokenHash} isSetupMode={isSetupMode} />
      ) : (
        <div className="auth-actions">
          <div role="alert" className="auth-alert">
            <AlertCircle aria-hidden="true" />
            <p>
              Liên kết thiết lập mật khẩu thiếu mã xác thực hoặc không hợp lệ. Vui lòng yêu cầu gửi
              lại liên kết mới.
            </p>
          </div>
          <Link href="/cms/forgot-password" className="auth-primary-button">
            <Mail aria-hidden="true" />
            <span>Yêu cầu liên kết mới</span>
          </Link>
          <Link href="/cms/login" className="auth-secondary-link">
            Quay lại trang đăng nhập
          </Link>
        </div>
      )}
    </AuthSurface>
  );
}
