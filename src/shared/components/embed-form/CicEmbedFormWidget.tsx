'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, ExternalLink, Loader2 } from 'lucide-react';
import {
  buildEmbedFormFallbackUrl,
  CIC_FORM_EMBED_SCRIPT_URL,
} from '@/shared/embedFormContract';

declare global {
  interface Window {
    CICForm?: {
      open?: (code: string, options?: Record<string, unknown>) => Promise<boolean>;
      scan?: () => void;
      __loaded?: boolean;
    };
  }
}

interface CicEmbedFormWidgetProps {
  embedFormKey: string;
  locale: 'vi' | 'en';
}

type WidgetState = 'loading' | 'ready' | 'error';

const SCRIPT_SELECTOR = `script[src="${CIC_FORM_EMBED_SCRIPT_URL}"]`;

function ensureCicFormScript(onLoad: () => void, onError: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  if (window.CICForm?.scan) {
    onLoad();
    return () => {};
  }

  let script = document.querySelector<HTMLScriptElement>(SCRIPT_SELECTOR);
  const handleLoad = () => onLoad();
  const handleError = () => onError();

  if (!script) {
    script = document.createElement('script');
    script.src = CIC_FORM_EMBED_SCRIPT_URL;
    script.async = true;
    script.dataset.cicFormLoader = 'true';
    script.addEventListener('load', handleLoad);
    script.addEventListener('error', handleError);
    document.head.appendChild(script);
  } else {
    script.addEventListener('load', handleLoad);
    script.addEventListener('error', handleError);
  }

  return () => {
    script?.removeEventListener('load', handleLoad);
    script?.removeEventListener('error', handleError);
  };
}

/**
 * Safely mounts an external CIC form (`chat.cic.com.vn/cic-form.js`) into a
 * dedicated keyed container so Next.js SPA navigations and preview modals
 * re-initialize cleanly. Shared across Public Web and CMS.
 */
export function CicEmbedFormWidget({ embedFormKey, locale }: CicEmbedFormWidgetProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [statusByKey, setStatusByKey] = useState<{ key: string; state: WidgetState }>({
    key: '',
    state: 'loading',
  });
  const widgetKey = `${embedFormKey}:${locale}`;
  const state: WidgetState = statusByKey.key === widgetKey ? statusByKey.state : 'loading';
  const isEn = locale === 'en';
  const fallbackUrl = buildEmbedFormFallbackUrl(embedFormKey);

  useEffect(() => {
    let active = true;
    let observer: MutationObserver | null = null;

    const markState = (next: WidgetState) => {
      if (active) setStatusByKey({ key: widgetKey, state: next });
    };

    const checkMounted = () => {
      const node = hostRef.current;
      if (!node || !active) return false;
      if (node.shadowRoot && node.shadowRoot.childNodes.length > 0) {
        markState('ready');
        return true;
      }
      return false;
    };

    const handleScriptReady = () => {
      if (!active) return;
      try {
        window.CICForm?.scan?.();
      } catch {
        markState('error');
        return;
      }
      if (checkMounted()) return;

      // cic-form.js fetches form schema asynchronously before attaching Shadow DOM children.
      observer = new MutationObserver(() => {
        checkMounted();
      });
      if (hostRef.current) {
        observer.observe(hostRef.current, { childList: true, subtree: true });
      }
    };

    const pollInterval = window.setInterval(() => {
      if (checkMounted()) {
        window.clearInterval(pollInterval);
      }
    }, 250);

    const failTimeout = window.setTimeout(() => {
      if (active && !checkMounted()) {
        markState('ready');
      }
    }, 4500);

    const cleanupScript = ensureCicFormScript(handleScriptReady, () => {
      markState('error');
    });

    return () => {
      active = false;
      cleanupScript();
      observer?.disconnect();
      window.clearInterval(pollInterval);
      window.clearTimeout(failTimeout);
    };
  }, [widgetKey]);

  return (
    <div className="space-y-4">
      {state === 'loading' && (
        <div
          className="flex items-center gap-2.5 rounded-[10px] border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600"
          role="status"
          aria-live="polite"
        >
          <Loader2 className="h-4 w-4 animate-spin text-orange-600 shrink-0" />
          <span>{isEn ? 'Loading registration form...' : 'Đang tải biểu mẫu đăng ký...'}</span>
        </div>
      )}

      {state === 'error' && (
        <div
          role="alert"
          className="rounded-[10px] border border-red-200 bg-red-50 p-4 text-sm text-red-700 space-y-2.5"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>
              {isEn
                ? 'Unable to load the embedded form right now. You can open it directly using the button below.'
                : 'Không thể tải biểu mẫu nhúng lúc này. Anh/chị có thể mở trực tiếp biểu mẫu bằng nút bên dưới.'}
            </span>
          </div>
          <a
            href={fallbackUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-[8px] bg-orange-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-orange-700"
          >
            <span>{isEn ? 'Open form in new tab' : 'Mở biểu mẫu ở tab mới'}</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      )}

      <div
        key={widgetKey}
        ref={hostRef}
        data-cic-form-embed={embedFormKey}
        data-lang={locale}
        className="w-full min-h-[120px]"
      />
    </div>
  );
}
