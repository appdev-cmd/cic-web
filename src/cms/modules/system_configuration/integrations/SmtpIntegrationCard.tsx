'use client';

import React, { useEffect, useState } from 'react';
import { Mail, RotateCcw, Save, Send, Shield, XCircle } from 'lucide-react';
import type {
  CmsIntegrationsViewData,
  CmsSmtpIntegrationsStatus,
} from '@/features/system-settings/domain/integrations';
import {
  saveSmtpIntegrationSchema,
  testSmtpEmailSchema,
} from '@/features/system-settings/schemas/integrationsInput';
import {
  resetCmsIntegrationToEnvAction,
  saveCmsSmtpIntegrationAction,
  testCmsSmtpIntegrationAction,
} from '@/features/system-settings/server/actions';
import { useCmsToast } from '@/cms/context/CmsToastContext';
import { sanitizeCmsErrorMessage } from '@/shared/ui/cms/errorUtils';
import { CmsButton } from '@/cms/components/ui/CmsButton';
import { IntegrationStatusBadge } from './IntegrationStatusBadge';

interface SmtpIntegrationCardProps {
  status: CmsSmtpIntegrationsStatus;
  onUpdated: (next: CmsIntegrationsViewData) => void;
}

function firstEmailFromList(raw: string): string {
  return raw
    .split(',')
    .map((part) => part.trim())
    .find(Boolean) ?? '';
}

export const SmtpIntegrationCard: React.FC<SmtpIntegrationCardProps> = ({
  status,
  onUpdated,
}) => {
  const { showToast } = useCmsToast();
  const [host, setHost] = useState(status.host.value);
  const [port, setPort] = useState(status.port.value);
  const [secure, setSecure] = useState(status.secure.value);
  const [user, setUser] = useState(status.user.value);
  const [passInput, setPassInput] = useState('');
  const [clearPass, setClearPass] = useState(false);
  const [fromName, setFromName] = useState(status.fromName.value);
  const [fromAddress, setFromAddress] = useState(status.fromAddress.value);
  const [adminNotificationEmail, setAdminNotificationEmail] = useState(
    status.adminNotificationEmail.value
  );
  const [testRecipient, setTestRecipient] = useState(
    firstEmailFromList(status.adminNotificationEmail.value || status.adminNotificationEmail.envHint || '')
  );
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    setHost(status.host.value);
    setPort(status.port.value);
    setSecure(status.secure.value);
    setUser(status.user.value);
    setPassInput('');
    setClearPass(false);
    setFromName(status.fromName.value);
    setFromAddress(status.fromAddress.value);
    setAdminNotificationEmail(status.adminNotificationEmail.value);
    setTestRecipient(
      firstEmailFromList(status.adminNotificationEmail.value || status.adminNotificationEmail.envHint || '')
    );
  }, [status]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const payload = {
      host: host.trim(),
      port: port.trim(),
      secure: secure as '' | 'auto' | 'true' | 'false',
      user: user.trim(),
      pass: passInput.trim() || undefined,
      clearPass,
      fromName: fromName.trim(),
      fromAddress: fromAddress.trim(),
      adminNotificationEmail: adminNotificationEmail.trim(),
    };
    const parsed = saveSmtpIntegrationSchema.safeParse(payload);
    if (!parsed.success) {
      showToast(
        parsed.error.issues[0]?.message || 'Dữ liệu cấu hình Email SMTP không hợp lệ.',
        'error'
      );
      return;
    }

    setSaving(true);
    try {
      const res = await saveCmsSmtpIntegrationAction(parsed.data);
      if ('error' in res) {
        showToast(res.error, 'error');
        return;
      }
      onUpdated(res.data);
      setPassInput('');
      setClearPass(false);
      showToast('Đã lưu cấu hình Email SMTP an toàn.', 'success');
    } catch (error) {
      showToast(sanitizeCmsErrorMessage(error, 'Không thể lưu cấu hình Email SMTP.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleResetToEnv = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const res = await resetCmsIntegrationToEnvAction({ category: 'smtp' });
      if ('error' in res) {
        showToast(res.error, 'error');
        return;
      }
      onUpdated(res.data);
      setPassInput('');
      setClearPass(false);
      setTestResult(null);
      showToast('Đã khôi phục cấu hình Email SMTP về ENV máy chủ.', 'success');
    } catch (error) {
      showToast(sanitizeCmsErrorMessage(error, 'Không thể đặt lại cấu hình Email SMTP.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleTestMail = async () => {
    if (testing) return;
    const parsed = testSmtpEmailSchema.safeParse({ recipientEmail: testRecipient.trim() });
    if (!parsed.success) {
      showToast(
        parsed.error.issues[0]?.message || 'Vui lòng nhập địa chỉ email nhận hợp lệ.',
        'error'
      );
      return;
    }

    setTesting(true);
    setTestResult(null);
    try {
      const res = await testCmsSmtpIntegrationAction(parsed.data);
      setTestResult({ ok: res.ok, message: res.message });
      showToast(res.message, res.ok ? 'success' : 'error');
    } catch (error) {
      const msg = sanitizeCmsErrorMessage(error, 'Gửi email thử nghiệm thất bại.');
      setTestResult({ ok: false, message: msg });
      showToast(msg, 'error');
    } finally {
      setTesting(false);
    }
  };

  const hasAnyOverride =
    status.host.activeSource === 'cms' ||
    status.port.activeSource === 'cms' ||
    status.secure.activeSource === 'cms' ||
    status.user.activeSource === 'cms' ||
    status.pass.hasDbOverride ||
    status.fromName.activeSource === 'cms' ||
    status.fromAddress.activeSource === 'cms' ||
    status.adminNotificationEmail.activeSource === 'cms';

  return (
    <form
      noValidate
      onSubmit={handleSave}
      className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-orange-50 text-orange-600 border border-orange-200/70 shrink-0">
            <Mail className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
              <span>Máy chủ gửi Email (SMTP) &amp; Thông báo Admin</span>
              <IntegrationStatusBadge
                source={
                  status.pass.activeSource === 'cms' || status.host.activeSource === 'cms'
                    ? 'cms'
                    : status.isConfigured
                      ? 'env'
                      : 'none'
                }
              />
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Dùng để gửi email xác nhận đăng ký sự kiện, yêu cầu tư vấn và cảnh báo quản trị. Trường nào để trống trên CMS sẽ tự động lấy từ <code className="font-mono text-[11px]">SMTP_* / MAIL_*</code>.
            </p>
          </div>
        </div>

        {hasAnyOverride && (
          <CmsButton
            type="button"
            size="sm"
            variant="secondary"
            disabled={saving || testing}
            leadingIcon={<RotateCcw className="w-3.5 h-3.5" />}
            onClick={handleResetToEnv}
          >
            Dùng lại ENV
          </CmsButton>
        )}
      </div>

      {/* SMTP Server Host / Port / Security */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-6 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
              SMTP Host
            </label>
            <IntegrationStatusBadge source={status.host.activeSource} />
          </div>
          <input
            type="text"
            value={host}
            disabled={saving}
            onChange={(e) => setHost(e.target.value)}
            placeholder={status.host.envHint ? `ENV: ${status.host.envHint}` : 'smtp.gmail.com'}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-mono text-slate-900 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>

        <div className="md:col-span-3 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-800 dark:text-slate-200">Port</label>
            <IntegrationStatusBadge source={status.port.activeSource} />
          </div>
          <input
            type="text"
            inputMode="numeric"
            value={port}
            disabled={saving}
            onChange={(e) => setPort(e.target.value)}
            placeholder={`ENV/Mặc định: ${status.port.envHint || '587'}`}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-mono text-slate-900 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>

        <div className="md:col-span-3 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-800 dark:text-slate-200">Bảo mật TLS</label>
            <IntegrationStatusBadge source={status.secure.activeSource} />
          </div>
          <select
            value={secure}
            disabled={saving}
            onChange={(e) => setSecure(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white cursor-pointer"
          >
            <option value="">Theo ENV ({status.secure.envHint || 'auto'})</option>
            <option value="auto">Tự động (465 SSL / 587 STARTTLS)</option>
            <option value="true">SSL/TLS trực tiếp (true)</option>
            <option value="false">STARTTLS / Không SSL (false)</option>
          </select>
        </div>
      </div>

      {/* SMTP Auth: User + Password */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Tài khoản SMTP (<code className="font-mono text-[11px]">smtp_user</code>)
            </label>
            <IntegrationStatusBadge source={status.user.activeSource} />
          </div>
          <input
            type="text"
            autoComplete="off"
            value={user}
            disabled={saving}
            onChange={(e) => setUser(e.target.value)}
            placeholder={status.user.envHint ? `ENV: ${status.user.envHint}` : 'noreply@cic.com.vn'}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-mono text-slate-900 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1">
              <Shield className="w-3.5 h-3.5 text-orange-500" />
              <span>Mật khẩu SMTP / App Password</span>
            </label>
            <div className="flex items-center gap-2">
              {status.pass.hasDbOverride && !clearPass && (
                <button
                  type="button"
                  onClick={() => {
                    setClearPass(true);
                    setPassInput('');
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 hover:text-red-700 cursor-pointer"
                >
                  <XCircle className="w-3 h-3" />
                  <span>Gỡ MK CMS</span>
                </button>
              )}
              {clearPass && (
                <button
                  type="button"
                  onClick={() => setClearPass(false)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-slate-800 dark:text-slate-300 dark:hover:text-slate-100 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Hủy gỡ</span>
                </button>
              )}
              <IntegrationStatusBadge source={status.pass.activeSource} />
            </div>
          </div>
          <input
            type="password"
            autoComplete="new-password"
            value={passInput}
            disabled={clearPass || saving}
            onChange={(e) => setPassInput(e.target.value)}
            placeholder={
              clearPass
                ? 'Sẽ xóa mật khẩu lưu trong CMS khi bấm Lưu...'
                : status.pass.maskedValue
                  ? `Đã cấu hình (${status.pass.maskedValue}) — nhập mới để đổi`
                  : 'Nhập mật khẩu SMTP (để trống để dùng ENV)'
            }
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-mono text-slate-900 outline-none focus:border-orange-500 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>
      </div>

      {/* Sender Identity + Admin Notification Recipient */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Tên người gửi
            </label>
            <IntegrationStatusBadge source={status.fromName.activeSource} />
          </div>
          <input
            type="text"
            value={fromName}
            disabled={saving}
            onChange={(e) => setFromName(e.target.value)}
            placeholder={status.fromName.envHint}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Email người gửi
            </label>
            <IntegrationStatusBadge source={status.fromAddress.activeSource} />
          </div>
          <input
            type="email"
            value={fromAddress}
            disabled={saving}
            onChange={(e) => setFromAddress(e.target.value)}
            placeholder={status.fromAddress.envHint}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-mono text-slate-900 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Email Admin nhận thông báo
            </label>
            <IntegrationStatusBadge source={status.adminNotificationEmail.activeSource} />
          </div>
          <input
            type="text"
            value={adminNotificationEmail}
            disabled={saving}
            onChange={(e) => setAdminNotificationEmail(e.target.value)}
            placeholder={status.adminNotificationEmail.envHint}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-mono text-slate-900 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>
      </div>

      {/* Test SMTP Send Strip + Save Action */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <input
            type="email"
            value={testRecipient}
            disabled={testing || saving}
            onChange={(e) => setTestRecipient(e.target.value)}
            placeholder="Nhập email nhận thử nghiệm..."
            className="min-w-[230px] flex-1 max-w-xs rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono text-slate-900 outline-none focus:border-orange-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
          <CmsButton
            type="button"
            size="sm"
            variant="secondary"
            disabled={saving}
            loading={testing}
            loadingText="Đang gửi..."
            leadingIcon={<Send className="w-3.5 h-3.5" />}
            onClick={handleTestMail}
          >
            Gửi email thử nghiệm
          </CmsButton>
        </div>

        <CmsButton
          type="submit"
          size="sm"
          variant="primary"
          loading={saving}
          loadingText="Đang lưu..."
          leadingIcon={<Save className="w-4 h-4" />}
        >
          Lưu cấu hình Email
        </CmsButton>
      </div>

      {testResult && (
        <div
          className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
            testResult.ok
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {testResult.message}
        </div>
      )}
    </form>
  );
};
