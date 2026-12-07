'use client';

import React, { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import type { CmsIntegrationsViewData } from '@/features/system-settings/domain/integrations';
import { GeminiIntegrationCard } from './GeminiIntegrationCard';
import { SmtpIntegrationCard } from './SmtpIntegrationCard';

interface IntegrationsTabProps {
  initialData: CmsIntegrationsViewData;
}

export const IntegrationsTab: React.FC<IntegrationsTabProps> = ({ initialData }) => {
  const [data, setData] = useState<CmsIntegrationsViewData>(initialData);

  useEffect(() => {
    setData(initialData);
  }, [initialData]);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Security Posture Banner */}
      <div className="rounded-2xl border border-orange-200/80 bg-orange-50/70 dark:border-orange-900/40 dark:bg-orange-950/20 p-4 flex items-start gap-3">
        <div className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-orange-200 text-orange-600 shrink-0">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div className="space-y-1 text-xs leading-relaxed">
          <p className="font-bold text-slate-900 dark:text-white">
            Cơ chế ưu tiên CMS → Fallback ENV &amp; Bảo mật đa lớp (Chỉ Quản trị viên)
          </p>
          <p className="text-slate-600 dark:text-slate-300">
            Mọi giá trị được cấu hình tại đây sẽ được ưu tiên sử dụng ngay lập tức; bất kỳ trường nào để trống hoặc bấm <strong>Dùng lại ENV</strong> sẽ tự động lấy từ biến môi trường máy chủ (<code className="font-mono text-[11px]">.env / Vercel Env</code>).
            Các bí mật như <strong>Gemini API Key</strong> và <strong>Mật khẩu SMTP</strong> được mã hóa <strong>AES-256-GCM</strong> trong bảng cách ly riêng (có RLS chặn hoàn toàn truy cập công khai), chỉ ghi một chiều và không bao giờ trả khóa gốc về trình duyệt.
            {' '}
            <span className="text-slate-500">
              (Chế độ khóa mã hóa:{' '}
              {data.encryptionMode === 'dedicated'
                ? 'Khóa riêng INTEGRATIONS_ENCRYPTION_KEY'
                : 'Dẫn xuất HKDF từ khóa máy chủ'}
              ).
            </span>
          </p>
        </div>
      </div>

      <GeminiIntegrationCard status={data.gemini} onUpdated={setData} />

      <SmtpIntegrationCard status={data.smtp} onUpdated={setData} />
    </div>
  );
};
