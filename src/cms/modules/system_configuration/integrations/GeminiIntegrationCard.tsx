'use client';

import React, { useEffect, useState } from 'react';
import { Activity, KeyRound, RotateCcw, Save, Sparkles, XCircle } from 'lucide-react';
import type {
  CmsGeminiIntegrationsStatus,
  CmsIntegrationsViewData,
} from '@/features/system-settings/domain/integrations';
import { saveGeminiIntegrationSchema } from '@/features/system-settings/schemas/integrationsInput';
import {
  resetCmsIntegrationToEnvAction,
  saveCmsGeminiIntegrationAction,
  testCmsGeminiIntegrationAction,
} from '@/features/system-settings/server/actions';
import { useCmsToast } from '@/cms/context/CmsToastContext';
import { sanitizeCmsErrorMessage } from '@/shared/ui/cms/errorUtils';
import { CmsButton } from '@/cms/components/ui/CmsButton';
import { IntegrationStatusBadge } from './IntegrationStatusBadge';

interface GeminiIntegrationCardProps {
  status: CmsGeminiIntegrationsStatus;
  onUpdated: (next: CmsIntegrationsViewData) => void;
}

const SUGGESTED_GEMINI_MODELS = [
  'gemini-flash-lite-latest',
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
  'gemini-2.5-pro',
];

export const GeminiIntegrationCard: React.FC<GeminiIntegrationCardProps> = ({
  status,
  onUpdated,
}) => {
  const { showToast } = useCmsToast();
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [clearApiKey, setClearApiKey] = useState(false);
  const [modelInput, setModelInput] = useState(status.model.value);
  const [fallbackModelInput, setFallbackModelInput] = useState(status.fallbackModel.value);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    setModelInput(status.model.value);
    setFallbackModelInput(status.fallbackModel.value);
    setApiKeyInput('');
    setClearApiKey(false);
  }, [status]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const payload = {
      apiKey: apiKeyInput.trim() || undefined,
      clearApiKey,
      model: modelInput.trim(),
      fallbackModel: fallbackModelInput.trim(),
    };
    const parsed = saveGeminiIntegrationSchema.safeParse(payload);
    if (!parsed.success) {
      showToast(
        parsed.error.issues[0]?.message || 'Dữ liệu cấu hình Gemini AI không hợp lệ.',
        'error'
      );
      return;
    }

    setSaving(true);
    try {
      const res = await saveCmsGeminiIntegrationAction(parsed.data);
      if ('error' in res) {
        showToast(res.error, 'error');
        return;
      }
      onUpdated(res.data);
      setApiKeyInput('');
      setClearApiKey(false);
      showToast('Đã lưu cấu hình Gemini AI an toàn.', 'success');
    } catch (error) {
      showToast(sanitizeCmsErrorMessage(error, 'Không thể lưu cấu hình Gemini AI.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleResetToEnv = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const res = await resetCmsIntegrationToEnvAction({ category: 'gemini' });
      if ('error' in res) {
        showToast(res.error, 'error');
        return;
      }
      onUpdated(res.data);
      setApiKeyInput('');
      setClearApiKey(false);
      setTestResult(null);
      showToast('Đã khôi phục Gemini AI về giá trị ENV máy chủ.', 'success');
    } catch (error) {
      showToast(sanitizeCmsErrorMessage(error, 'Không thể đặt lại cấu hình Gemini AI.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    if (testing) return;
    setTesting(true);
    setTestResult(null);
    try {
      const res = await testCmsGeminiIntegrationAction();
      setTestResult({ ok: res.ok, message: res.message });
      showToast(res.message, res.ok ? 'success' : 'error');
    } catch (error) {
      const msg = sanitizeCmsErrorMessage(error, 'Kiểm tra kết nối Gemini thất bại.');
      setTestResult({ ok: false, message: msg });
      showToast(msg, 'error');
    } finally {
      setTesting(false);
    }
  };

  const hasAnyOverride =
    status.apiKey.hasDbOverride ||
    status.model.activeSource === 'cms' ||
    status.fallbackModel.activeSource === 'cms';

  return (
    <form
      noValidate
      onSubmit={handleSave}
      className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-orange-50 text-orange-600 border border-orange-200/70 shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
              <span>Google Gemini AI</span>
              <IntegrationStatusBadge source={status.apiKey.activeSource} />
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Dùng cho tính năng AI hỗ trợ nội dung &amp; SEO. Nếu để trống trên CMS, hệ thống tự động lấy từ biến môi trường <code className="font-mono text-[11px]">GEMINI_*</code>.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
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
          <CmsButton
            type="button"
            size="sm"
            variant="secondary"
            disabled={saving}
            loading={testing}
            loadingText="Đang thử..."
            leadingIcon={<Activity className="w-3.5 h-3.5" />}
            onClick={handleTest}
          >
            Kiểm tra kết nối Gemini
          </CmsButton>
        </div>
      </div>

      {/* API Key (write-only encrypted secret) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <KeyRound className="w-3.5 h-3.5 text-orange-500" />
            <span>Gemini API Key</span>
            <IntegrationStatusBadge source={status.apiKey.activeSource} />
          </label>
          {status.apiKey.hasDbOverride && !clearApiKey && (
            <button
              type="button"
              onClick={() => {
                setClearApiKey(true);
                setApiKeyInput('');
              }}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 hover:text-red-700 cursor-pointer"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>Gỡ key CMS (quay về ENV)</span>
            </button>
          )}
          {clearApiKey && (
            <button
              type="button"
              onClick={() => setClearApiKey(false)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-slate-800 dark:text-slate-300 dark:hover:text-slate-100 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Hủy gỡ</span>
            </button>
          )}
        </div>

        <input
          type="password"
          autoComplete="new-password"
          value={apiKeyInput}
          disabled={clearApiKey || saving}
          onChange={(e) => setApiKeyInput(e.target.value)}
          placeholder={
            clearApiKey
              ? 'Sẽ xóa key lưu trong CMS khi bấm Lưu...'
              : status.apiKey.maskedValue
                ? `Đã cấu hình (${status.apiKey.maskedValue}) — nhập key mới nếu muốn thay thế`
                : 'Nhập Gemini API Key (ví dụ: AIza...) hoặc để trống để dùng ENV'
          }
          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-mono text-slate-900 outline-none focus:border-orange-500 disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        />

        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          API Key chỉ cho phép ghi mới (write-only), mã hóa AES-256-GCM tại máy chủ và không bao giờ gửi ngược khóa gốc về trình duyệt.
          {status.apiKey.hasEnvFallback && ' ENV máy chủ hiện đang có GEMINI_API_KEY sẵn sàng làm fallback.'}
        </p>
      </div>

      {/* Model & Fallback Model */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Model chính (<code className="font-mono text-[11px]">gemini_model</code>)
            </label>
            <IntegrationStatusBadge source={status.model.activeSource} />
          </div>
          <input
            type="text"
            list="gemini-model-suggestions"
            value={modelInput}
            disabled={saving}
            onChange={(e) => setModelInput(e.target.value)}
            placeholder={`Để trống = ${status.model.envHint}`}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-mono text-slate-900 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
          <p className="text-[11px] text-slate-400">
            Fallback ENV/mặc định: <code className="font-mono">{status.model.envHint}</code>
          </p>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Model dự phòng (<code className="font-mono text-[11px]">gemini_fallback_model</code>)
            </label>
            <IntegrationStatusBadge source={status.fallbackModel.activeSource} />
          </div>
          <input
            type="text"
            list="gemini-model-suggestions"
            value={fallbackModelInput}
            disabled={saving}
            onChange={(e) => setFallbackModelInput(e.target.value)}
            placeholder={`Để trống = ${status.fallbackModel.envHint}`}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-mono text-slate-900 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
          <p className="text-[11px] text-slate-400">
            Fallback ENV/mặc định: <code className="font-mono">{status.fallbackModel.envHint}</code>
          </p>
        </div>
      </div>

      <datalist id="gemini-model-suggestions">
        {SUGGESTED_GEMINI_MODELS.map((m) => (
          <option key={m} value={m} />
        ))}
      </datalist>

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

      <div className="flex items-center justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
        <CmsButton
          type="submit"
          size="sm"
          variant="primary"
          loading={saving}
          loadingText="Đang lưu..."
          leadingIcon={<Save className="w-4 h-4" />}
        >
          Lưu cấu hình Gemini
        </CmsButton>
      </div>
    </form>
  );
};
