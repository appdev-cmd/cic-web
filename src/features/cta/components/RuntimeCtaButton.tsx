'use client';

import React, { useState, useEffect } from 'react';
import type { CtaEntity } from '../types';
import * as Icons from 'lucide-react';

interface RuntimeCtaButtonProps {
  cta?: CtaEntity;
  code?: string;
  workspace?: 'vi' | 'en';
  fallbackLabel?: string;
  className?: string;
  onOpenForm?: (formId: string, title: string) => void;
}

export const RuntimeCtaButton: React.FC<RuntimeCtaButtonProps> = ({
  cta: initialCta,
  code,
  workspace = 'vi',
  fallbackLabel,
  className = '',
  onOpenForm,
}) => {
  const [cta, setCta] = useState<CtaEntity | null>(initialCta || null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!cta && code) {
      setLoading(true);
      fetch(`/api/cta/${encodeURIComponent(code)}?workspace=${workspace}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data) setCta(data);
        })
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [code, workspace, cta]);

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
    const config: Record<string, any> = (cta.actionConfig as Record<string, any>) || {};

    switch (cta.actionType) {
      case 'open_form': {
        const targetFormId = String(config.formId || cta.formId || '').trim();
        if (targetFormId && onOpenForm) {
          onOpenForm(targetFormId, cta.displayText);
        } else if (targetFormId) {
          window.dispatchEvent(
            new CustomEvent('open-cta-form', {
              detail: { formId: targetFormId, title: cta.displayText },
            })
          );
        }
        break;
      }

      case 'redirect_internal': {
        const path = config.url || '/';
        if (config.openInNewTab) {
          window.open(path, '_blank', 'noopener,noreferrer');
        } else {
          window.location.href = path;
        }
        break;
      }

      case 'redirect_external': {
        const url = config.url || '#';
        if (config.openInNewTab !== false) {
          window.open(url, '_blank', 'noopener,noreferrer');
        } else {
          window.location.href = url;
        }
        break;
      }

      case 'scroll_to_section': {
        const secId = (config.sectionId || '').replace(/^#/, '');
        const elem = document.getElementById(secId);
        if (elem) {
          elem.scrollIntoView({ behavior: 'smooth' });
        }
        break;
      }

      case 'download_file': {
        const fileId = config.fileId || cta.mediaAssetId;
        if (fileId) {
          window.open(`/api/media/${fileId}`, '_blank');
        }
        break;
      }

      case 'call_phone': {
        const phone = config.phoneNumber || '';
        if (phone) window.location.href = `tel:${phone.replace(/\s+/g, '')}`;
        break;
      }

      case 'send_email': {
        const email = config.emailAddress || '';
        if (email) window.location.href = `mailto:${email}`;
        break;
      }

      default:
        break;
    }
  };

  // Resolve Icon
  const IconComponent = cta.icon && (Icons as any)[cta.icon] ? (Icons as any)[cta.icon] : null;

  // Variants (no harsh black buttons in light mode)
  const variantStyles = {
    primary: 'bg-orange-600 hover:bg-orange-700 text-white shadow-sm hover:shadow',
    secondary: 'border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 shadow-xs',
    outline: 'border-2 border-orange-600 bg-white text-orange-600 hover:bg-orange-50',
    gradient: 'bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white shadow-md',
  }[cta.styleVariant] || 'bg-orange-600 text-white';

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all cursor-pointer ${variantStyles} ${className}`}
    >
      {IconComponent && <IconComponent size={16} />}
      <span>{cta.displayText}</span>
    </button>
  );
};
