import { MailQuestion } from 'lucide-react';
import { getPublicSystemSettings } from '@/features/system-settings/server/queries';
import { AuthSurface } from '@/shared/ui/application';
import { ForgotPasswordForm } from './ForgotPasswordForm';

export const metadata = {
  title: 'Quên mật khẩu | CIC CMS',
  robots: { index: false, follow: false },
};

export default async function CmsForgotPasswordPage() {
  const settings = await getPublicSystemSettings('vi');
  const logoUrl = (settings.values.logo || settings.values.logo_white || '').trim();
  const siteName = settings.values.site_name || 'CIC Technology';

  return (
    <AuthSurface
      title="Quên mật khẩu"
      description="Nhập email tài khoản quản trị CIC của bạn để nhận liên kết đặt lại mật khẩu mới."
      icon={<MailQuestion aria-hidden="true" />}
      logoUrl={logoUrl}
      siteName={siteName}
    >
      <ForgotPasswordForm />
    </AuthSurface>
  );
}
