'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { RuntimeCtaButton } from './RuntimeCtaButton';
import {
  extractRichTextEmbedsForPortal,
  hasRichTextEmbeds,
  parseRichTextEmbeds,
  type RichTextEmbedAlignment,
} from './parseRichTextEmbeds';
import { RuntimeEmbeddedForm } from './RuntimeEmbeddedForm';
import { RuntimeCtaFormModal } from './RuntimeCtaFormModal';

interface RichTextContentProps {
  html: string;
  className?: string;
  workspace?: 'vi' | 'en';
  tone?: 'default' | 'inverse';
}

const ALIGN_WRAPPER_CLASS: Record<RichTextEmbedAlignment, string> = {
  left: 'flex justify-start',
  center: 'flex justify-center',
  right: 'flex justify-end',
  full: 'block w-full',
};

export const RichTextContent: React.FC<RichTextContentProps> = ({
  html,
  className = '',
  workspace = 'vi',
  tone = 'default',
}) => {
  const [modalForm, setModalForm] = useState<{ formId: string; title: string; ctaId?: string } | null>(null);
  const portalHostRef = useRef<HTMLDivElement | null>(null);
  const [slotElements, setSlotElements] = useState<Record<string, HTMLElement>>({});

  const hasEmbeds = useMemo(() => hasRichTextEmbeds(html), [html]);
  const portalData = useMemo(
    () => (hasEmbeds ? extractRichTextEmbedsForPortal(html) : null),
    [hasEmbeds, html],
  );
  const segments = useMemo(
    () => (hasEmbeds && !portalData?.hasNestedEmbed ? parseRichTextEmbeds(html) : []),
    [hasEmbeds, portalData?.hasNestedEmbed, html],
  );

  useEffect(() => {
    if (!portalData?.hasNestedEmbed || !portalHostRef.current) {
      setSlotElements({});
      return;
    }

    const nextSlots: Record<string, HTMLElement> = {};
    const nodes = portalHostRef.current.querySelectorAll<HTMLElement>('[data-cic-embed-slot]');
    nodes.forEach((node) => {
      const slotId = node.getAttribute('data-cic-embed-slot');
      if (slotId) {
        nextSlots[slotId] = node;
      }
    });
    setSlotElements(nextSlots);
  }, [portalData?.hasNestedEmbed, portalData?.htmlWithSlots]);

  const resolvedClassName = useMemo(() => {
    const tokens = new Set(className.split(/\s+/).filter(Boolean));
    tokens.add('ck-content');
    tokens.add('article-rich-content');
    if (tone === 'inverse') {
      tokens.add('article-rich-content--inverse');
    }
    return Array.from(tokens).join(' ');
  }, [className, tone]);

  const renderEmbedNode = (embed: {
    kind: 'cta' | 'form';
    referenceId: string;
    label: string;
    alignment: RichTextEmbedAlignment;
  }) => {
    if (embed.kind === 'cta') {
      return (
        <div data-rich-embed="true" className={`my-5 ${ALIGN_WRAPPER_CLASS[embed.alignment]}`}>
          <RuntimeCtaButton
            code={embed.referenceId}
            workspace={workspace}
            fallbackLabel={embed.label}
            className={embed.alignment === 'full' ? 'w-full' : ''}
            onOpenForm={(formId, title, ctaId) => setModalForm({ formId, title, ctaId })}
          />
        </div>
      );
    }

    return (
      <div
        data-rich-embed="true"
        className={
          embed.alignment === 'full'
            ? 'my-6 w-full'
            : `my-6 max-w-xl ${
                embed.alignment === 'center'
                  ? 'mx-auto'
                  : embed.alignment === 'right'
                  ? 'ml-auto'
                  : 'mr-auto'
              }`
        }
      >
        <RuntimeEmbeddedForm formCodeOrId={embed.referenceId} workspace={workspace} />
      </div>
    );
  };

  if (!html) return null;

  if (!hasEmbeds) {
    return <div className={resolvedClassName} dangerouslySetInnerHTML={{ __html: html }} />;
  }

  if (portalData?.hasNestedEmbed) {
    return (
      <>
        <div
          ref={portalHostRef}
          className={resolvedClassName}
          dangerouslySetInnerHTML={{ __html: portalData.htmlWithSlots }}
        />
        {portalData.embeds.map((embed) => {
          const target = slotElements[embed.slotId];
          if (!target) return null;
          return createPortal(renderEmbedNode(embed), target, embed.slotId);
        })}

        {modalForm && (
          <RuntimeCtaFormModal
            formId={modalForm.formId}
            title={modalForm.title}
            ctaId={modalForm.ctaId}
            workspace={workspace}
            onClose={() => setModalForm(null)}
          />
        )}
      </>
    );
  }

  return (
    <>
      <div className={resolvedClassName}>
        {segments.map((segment, index) => {
          if (segment.kind === 'html') {
            return (
              <div
                key={`html-${index}`}
                dangerouslySetInnerHTML={{ __html: segment.html }}
              />
            );
          }

          return (
            <React.Fragment key={`${segment.kind}-${segment.referenceId}-${index}`}>
              {renderEmbedNode(segment)}
            </React.Fragment>
          );
        })}
      </div>

      {modalForm && (
        <RuntimeCtaFormModal
          formId={modalForm.formId}
          title={modalForm.title}
          ctaId={modalForm.ctaId}
          workspace={workspace}
          onClose={() => setModalForm(null)}
        />
      )}
    </>
  );
};
