import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AlertCircle, CheckCircle2, LockKeyhole, Mail } from 'lucide-react';
import { AuthSurface } from '@/shared/ui/application';
import { getPublicSystemSettings } from '@/features/system-settings/server/queries';
import { getCurrentCmsPrincipal } from '@/server/auth/guards';
import { loginAction } from './actions';
import { LoginSubmitButton } from './LoginSubmitButton';

export const metadata = { title: 'Đăng nhập CMS', robots: { index: false, follow: false } };
const messages: Record<string, string> = {
  invalid: 'Email hoặc mật khẩu không đúng. Vui lòng kiểm tra và thử lại.',
  unavailable: 'Không thể kết nối dịch vụ đăng nhập. Vui lòng kiểm tra mạng và thử lại sau.',
  validation: 'Vui lòng nhập email và mật khẩu hợp lệ.',
  expired: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để tiếp tục.',
  logout: 'Không thể kết thúc phiên đăng nhập. Vui lòng thử lại.',
  rate_limited: 'Quá nhiều yêu cầu đăng nhập không thành công. Vui lòng thử lại sau ít phút.',
};
const notices: Record<string, string> = {
  password_updated: 'Đặt mật khẩu thành công! Vui lòng đăng nhập bằng mật khẩu mới.',
};
interface LoginSearchParams { error?: string; notice?: string; returnTo?: string; }

export default async function CmsLoginPage({ searchParams }: Readonly<{ searchParams: Promise<LoginSearchParams> }>) {
  let isAuthenticated = false;
  try {
    await getCurrentCmsPrincipal();
    isAuthenticated = true;
  } catch {
    isAuthenticated = false;
  }
  if (isAuthenticated) {
    redirect('/cms/dashboard');
  }

  const [params, settings] = await Promise.all([searchParams, getPublicSystemSettings('vi')]);
  const logoUrl = (settings.values.logo || settings.values.logo_white || '').trim();
  const siteName = settings.values.site_name || 'CIC Technology';
  const errorMessage = params.error ? messages[params.error] : undefined;
  const noticeMessage = params.notice ? notices[params.notice] : undefined;
  return (
    <AuthSurface title="Chào mừng trở lại" description="Đăng nhập bằng tài khoản được cấp để truy cập hệ thống quản trị." logoUrl={logoUrl} siteName={siteName}>
      <form action={loginAction} className="auth-form">
        {noticeMessage ? (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <p className="m-0">{noticeMessage}</p>
          </div>
        ) : null}
        {errorMessage ? <div role="alert" className="auth-alert"><AlertCircle aria-hidden="true" /><p>{errorMessage}</p></div> : null}
        <input type="hidden" name="returnTo" value={params.returnTo && params.returnTo !== '/cms' ? params.returnTo : '/cms/dashboard'} />
        <label className="auth-field">
          <span>Email</span>
          <span className="auth-input-wrap"><Mail aria-hidden="true" /><input name="email" type="email" inputMode="email" autoComplete="username" placeholder="tenban@cic.com.vn" required autoFocus /></span>
        </label>
        <label className="auth-field">
          <span>Mật khẩu</span>
          <span className="auth-input-wrap"><LockKeyhole aria-hidden="true" /><input name="password" type="password" autoComplete="current-password" placeholder="Nhập mật khẩu" required /></span>
        </label>
        <div className="-mt-2 flex justify-end">
          <Link href="/cms/forgot-password" className="auth-secondary-link">
            Quên mật khẩu?
          </Link>
        </div>
        <LoginSubmitButton />
        <p className="auth-help">Nếu bạn gặp vấn đề khi đăng nhập, vui lòng liên hệ quản trị viên hệ thống.</p>
      </form>
    </AuthSurface>
  );
}
