'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import * as Icons from 'lucide-react';
import { sanitizeHref } from '@/shared/lib/sanitize';
import { resolveSectionAnchorId } from '@/shared/sectionAnchors';
import {
  buildEmbedFormPageHref,
  parseEmbedFormEntityFromPathname,
  type EmbedFormEntityRef,
} from '@/shared/embedFormContract';

export interface RuntimeCtaData {
  id?: string;
  code?: string;
  displayText: string;
  icon?: string | null;
  styleVariant?: 'primary' | 'secondary' | 'outline' | 'gradient' | string;
  actionType: string;
  actionConfig?: Record<string, unknown> | null;
  formId?: string | number | null;
  mediaAssetId?: string | number | null;
}

interface RuntimeCtaButtonProps {
  cta?: RuntimeCtaData;
  code?: string;
  workspace?: 'vi' | 'en';
  fallbackLabel?: string;
  className?: string;
  embedContext?: EmbedFormEntityRef | null;
  onOpenForm?: (formId: string, title: string, ctaId?: string) => void;
}

const VARIANT_STYLES: Record<string, string> = {
  primary: 'bg-orange-600 hover:bg-orange-700 text-white shadow-sm hover:shadow',
  secondary: 'border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 shadow-xs',
  outline: 'border-2 border-orange-600 bg-white text-orange-600 hover:bg-orange-50',
  gradient: 'bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white shadow-md',
};

type LucideIconComponent = React.ComponentType<{ size?: number }>;

function renderLucideIcon(iconName?: string | null): React.ReactNode {
  if (!iconName) return null;
  const candidate = (Icons as unknown as Record<string, unknown>)[iconName];
  if (typeof candidate === 'function' || (typeof candidate === 'object' && candidate !== null)) {
    return React.createElement(candidate as LucideIconComponent, { size: 16 });
  }
  return null;
}

export const RuntimeCtaButton: React.FC<RuntimeCtaButtonProps> = ({
  cta: initialCta,
  code,
  workspace = 'vi',
  fallbackLabel,
  className = '',
  embedContext,
  onOpenForm,
}) => {
  const router = useRouter();
  const requestKey = !initialCta && code ? `${workspace}:${code}` : null;
  const [fetched, setFetched] = useState<{ key: string; cta: RuntimeCtaData | null } | null>(null);

  useEffect(() => {
    if (!requestKey || !code) return;
    let active = true;

    fetch(`/api/cta/${encodeURIComponent(code)}?workspace=${encodeURIComponent(workspace)}`)
      .then((res) => (res.ok ? (res.json() as Promise<RuntimeCtaData>) : null))
      .then((data) => {
        if (active) setFetched({ key: requestKey, cta: data });
      })
      .catch(() => {
        if (active) setFetched({ key: requestKey, cta: null });
      });

    return () => {
      active = false;
    };
  }, [requestKey, code, workspace]);

  const loading = Boolean(requestKey && fetched?.key !== requestKey);
  const cta = initialCta ?? (requestKey && fetched?.key === requestKey ? fetched.cta : null);

  if (loading) {
    return (
      <span className="inline-flex h-11 min-w-36 items-center justify-center rounded-xl bg-orange-100/80 px-6 text-xs font-bold text-orange-700 animate-pulse">
        {fallbackLabel || '...'}
      </span>
    );
  }

  if (!cta) return null;

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    const config = cta.actionConfig ?? {};

    switch (cta.actionType) {
      case 'open_form': {
        const targetFormId = String(config.formId ?? cta.formId ?? '').trim();
        const ctaIdStr = cta.id ? String(cta.id) : undefined;
        if (targetFormId && onOpenForm) {
          onOpenForm(targetFormId, cta.displayText, ctaIdStr);
        } else if (targetFormId) {
          window.dispatchEvent(
            new CustomEvent('open-cta-form', {
              detail: { formId: targetFormId, title: cta.displayText, ctaId: ctaIdStr },
            })
          );
        }
        break;
      }

      case 'embed_form_page': {
        const resolvedCode = (cta.code ?? code ?? '').trim();
        if (!resolvedCode) break;
        const context =
          embedContext ??
          (typeof window !== 'undefined'
            ? parseEmbedFormEntityFromPathname(window.location.pathname)
            : null);
        const href = buildEmbedFormPageHref({
          locale: workspace,
          ctaCode: resolvedCode,
          entityType: context?.entityType,
          slug: context?.slug,
        });
        if (config.openInNewTab === true) {
          window.open(href, '_blank', 'noopener,noreferrer');
        } else {
          router.push(href);
        }
        break;
      }

      case 'redirect_internal': {
        const rawPath = typeof config.url === 'string' && config.url.trim() ? config.url.trim() : '/';
        const safePath = rawPath.startsWith('/') && !rawPath.startsWith('//') ? rawPath : '/';
        if (config.openInNewTab) {
          window.open(safePath, '_blank', 'noopener,noreferrer');
        } else {
          window.location.href = safePath;
        }
        break;
      }

      case 'redirect_external': {
        const rawUrl = typeof config.url === 'string' ? config.url.trim() : '';
        const safeUrl = sanitizeHref(rawUrl, '');
        if (!safeUrl) break;
        if (config.openInNewTab !== false) {
          window.open(safeUrl, '_blank', 'noopener,noreferrer');
        } else {
          window.location.href = safeUrl;
        }
        break;
      }

      case 'scroll_to_section': {
        const rawSecId = typeof config.sectionId === 'string' ? config.sectionId : '';
        const secId = resolveSectionAnchorId(rawSecId);
        const elem = secId ? document.getElementById(secId) : null;
        if (elem) elem.scrollIntoView({ behavior: 'smooth' });
        break;
      }

      case 'download_file': {
        const fileId = config.fileId ?? cta.mediaAssetId;
        if (fileId) {
          window.open(`/api/media/${encodeURIComponent(String(fileId))}`, '_blank', 'noopener,noreferrer');
        }
        break;
      }

      case 'call_phone': {
        const phone = typeof config.phoneNumber === 'string' ? config.phoneNumber : '';
        if (phone) window.location.href = `tel:${phone.replace(/\s+/g, '')}`;
        break;
      }

      case 'send_email': {
        const email = typeof config.emailAddress === 'string' ? config.emailAddress.trim() : '';
        const subject = typeof config.emailSubject === 'string' ? config.emailSubject.trim() : '';
        if (email) {
          window.location.href = `mailto:${email}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`;
        }
        break;
      }

      default:
        break;
    }
  };

  const iconNode = renderLucideIcon(cta.icon);
  const variantClass = VARIANT_STYLES[cta.styleVariant ?? 'primary'] ?? VARIANT_STYLES.primary;

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all cursor-pointer ${variantClass} ${className}`}
    >
      {iconNode}
      <span>{cta.displayText}</span>
    </button>
  );
};
