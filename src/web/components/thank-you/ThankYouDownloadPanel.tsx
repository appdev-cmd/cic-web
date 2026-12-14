'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Clock, Download, ExternalLink, FileDown, XCircle } from 'lucide-react';
import type { FormLocale } from '@/shared/lib/form-validation';
import { triggerProductDownload } from '@/web/features/products/downloadUnlockSession';

export interface ThankYouDownloadItem {
  id: string;
  name: string;
  size?: string;
  downloadUrl: string;
  isExternal: boolean;
}

export interface ThankYouDownloadContext {
  productId: number;
  productName: string;
  productSlug: string;
  selectedDocumentName?: string;
  documents: ThankYouDownloadItem[];
}

interface ThankYouDownloadPanelProps {
  locale: FormLocale;
  context: ThankYouDownloadContext;
  isPreview?: boolean;
}

const AUTO_DOWNLOAD_SECONDS = 5;

export function ThankYouDownloadPanel({
  locale,
  context,
  isPreview = false,
}: ThankYouDownloadPanelProps) {
  const isEn = locale === 'en';
  const { selectedDocumentName, documents } = context;

  const { primaryDoc, otherDocs } = useMemo(() => {
    if (documents.length === 0) {
      return { primaryDoc: null, otherDocs: [] as ThankYouDownloadItem[] };
    }
    const targetName = selectedDocumentName?.trim().toLowerCase();
    const matchedIndex = targetName
      ? documents.findIndex((doc) => doc.name.trim().toLowerCase() === targetName)
      : -1;
    const primaryIndex = matchedIndex >= 0 ? matchedIndex : 0;
    const primary = documents[primaryIndex];
    const others = documents.filter((_, idx) => idx !== primaryIndex);
    return { primaryDoc: primary, otherDocs: others };
  }, [documents, selectedDocumentName]);

  const [secondsLeft, setSecondsLeft] = useState<number>(AUTO_DOWNLOAD_SECONDS);
  const [autoCancelled, setAutoCancelled] = useState<boolean>(isPreview);
  const [downloadStarted, setDownloadStarted] = useState<boolean>(false);
  const autoTriggeredRef = useRef<boolean>(false);

  useEffect(() => {
    if (!primaryDoc || autoCancelled || downloadStarted || isPreview || secondsLeft <= 0) return;

    const timer = window.setTimeout(() => {
      if (secondsLeft <= 1) {
        if (!autoTriggeredRef.current) {
          autoTriggeredRef.current = true;
          triggerProductDownload(primaryDoc.downloadUrl, {
            openInNewTab: primaryDoc.isExternal,
            fileName: primaryDoc.name,
          });
        }
        setSecondsLeft(0);
        setDownloadStarted(true);
      } else {
        setSecondsLeft((prev) => prev - 1);
      }
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [primaryDoc, secondsLeft, autoCancelled, downloadStarted, isPreview]);

  if (!primaryDoc) return null;

  const handleManualDownload = (doc: ThankYouDownloadItem, isPrimary = false) => {
    triggerProductDownload(doc.downloadUrl, {
      openInNewTab: doc.isExternal,
      fileName: doc.name,
    });
    if (isPrimary) {
      autoTriggeredRef.current = true;
      setDownloadStarted(true);
    }
  };

  const progressPercent = Math.min(
    100,
    Math.round(((AUTO_DOWNLOAD_SECONDS - secondsLeft) / AUTO_DOWNLOAD_SECONDS) * 100),
  );

  return (
    <div className="text-left space-y-4">
      <div className="rounded-xl border border-orange-200 bg-orange-50/60 p-4 sm:p-5 space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
              <FileDown className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-wider text-orange-700 block">
                {isEn ? 'Selected Package' : 'Tệp đã chọn tải'}
              </span>
              <p className="text-sm sm:text-base font-extrabold text-slate-900 break-words">
                {primaryDoc.name}
              </p>
            </div>
          </div>

          {!autoCancelled && !downloadStarted && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-600 px-3 py-1 text-xs font-bold text-white shrink-0">
              <Clock className="w-3.5 h-3.5" />
              {secondsLeft}s
            </span>
          )}
          {downloadStarted && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-700 shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {isEn ? 'Started' : 'Đã kích hoạt'}
            </span>
          )}
        </div>

        {!autoCancelled && !downloadStarted && (
          <div className="space-y-1.5">
            <div className="h-1.5 w-full rounded-full bg-orange-100 overflow-hidden">
              <div
                className="h-full bg-orange-600 transition-all duration-700"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
              <span>
                {isEn
                  ? `Automatic download will start in ${secondsLeft}s...`
                  : `Hệ thống sẽ tự động tải xuống sau ${secondsLeft} giây...`}
              </span>
              <button
                type="button"
                onClick={() => setAutoCancelled(true)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-orange-700 cursor-pointer shrink-0"
              >
                <XCircle className="w-3.5 h-3.5" />
                {isEn ? 'Cancel auto-download' : 'Hủy tự động tải'}
              </button>
            </div>
          </div>
        )}

        {downloadStarted && (
          <p className="text-xs font-medium text-emerald-800">
            {isEn
              ? 'Download started — if your browser did not prompt or blocked a popup, click "Download Now" below.'
              : 'Đang tải xuống — nếu trình duyệt chưa tự lưu hoặc chặn cửa sổ mới, vui lòng nhấn nút "Tải xuống ngay" bên dưới.'}
          </p>
        )}

        <button
          type="button"
          onClick={() => handleManualDownload(primaryDoc, true)}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 hover:bg-orange-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors cursor-pointer"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>{isEn ? 'Download Now' : 'Tải xuống ngay'}</span>
        </button>
      </div>

      {otherDocs.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            {isEn ? 'Other installers & guides for this product' : 'Các bộ cài & tài liệu khác của sản phẩm'}
          </p>
          <div className="space-y-2">
            {otherDocs.map((doc, idx) => (
              <button
                key={`${doc.id}-${idx}`}
                type="button"
                onClick={() => handleManualDownload(doc, false)}
                className="w-full flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-left hover:border-orange-500 hover:bg-orange-50/30 transition-colors cursor-pointer group"
              >
                <span className="text-xs sm:text-sm font-semibold text-slate-800 group-hover:text-orange-700 truncate">
                  {doc.name}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-orange-600 shrink-0">
                  <ExternalLink className="w-3.5 h-3.5" />
                  {isEn ? 'Download' : 'Tải về'}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
