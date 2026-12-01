import Link from 'next/link';
import { LogIn, ShieldAlert } from 'lucide-react';
import { AuthSurface } from '@/shared/ui/application';
import { getPublicSystemSettings } from '@/features/system-settings/server/queries';

export const metadata = { title: 'Yêu cầu đăng nhập', robots: { index: false, follow: false } };
export default async function CmsUnauthorizedPage() {
  const settings = await getPublicSystemSettings('vi');
  const logoUrl = (settings.values.logo || settings.values.logo_white || '').trim();
  return (
    <AuthSurface title="Phiên đăng nhập đã kết thúc" description="Để bảo vệ tài khoản, vui lòng đăng nhập lại trước khi tiếp tục làm việc." icon={<ShieldAlert />} logoUrl={logoUrl} siteName={settings.values.site_name}>
      <div className="auth-actions">
        <Link href="/cms/login" className="auth-primary-button"><LogIn aria-hidden="true" />Đến trang đăng nhập</Link>
        <Link href="/" className="auth-secondary-link">Về website CIC</Link>
      </div>
    </AuthSurface>
  );
}
