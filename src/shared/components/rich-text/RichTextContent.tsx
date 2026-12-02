'use client';

import React, { useMemo, useState } from 'react';
import { RuntimeCtaButton } from '@/features/cta/components/RuntimeCtaButton';
import { hasRichTextEmbeds, parseRichTextEmbeds, type RichTextEmbedAlignment } from './parseRichTextEmbeds';
import { RuntimeEmbeddedForm } from './RuntimeEmbeddedForm';
import { RuntimeCtaFormModal } from './RuntimeCtaFormModal';

interface RichTextContentProps {
  html: string;
  className?: string;
  workspace?: 'vi' | 'en';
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
}) => {
  const [modalForm, setModalForm] = useState<{ formId: string; title: string } | null>(null);

  const hasEmbeds = useMemo(() => hasRichTextEmbeds(html), [html]);
  const segments = useMemo(() => (hasEmbeds ? parseRichTextEmbeds(html) : []), [hasEmbeds, html]);

  if (!html) return null;

  if (!hasEmbeds) {
    return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
  }

  return (
    <>
      <div className={className}>
        {segments.map((segment, index) => {
          if (segment.kind === 'html') {
            return (
              <div
                key={`html-${index}`}
                dangerouslySetInnerHTML={{ __html: segment.html }}
              />
            );
          }

          if (segment.kind === 'cta') {
            return (
              <div key={`cta-${segment.referenceId}-${index}`} className={`my-5 ${ALIGN_WRAPPER_CLASS[segment.alignment]}`}>
                <RuntimeCtaButton
                  code={segment.referenceId}
                  workspace={workspace}
                  fallbackLabel={segment.label}
                  className={segment.alignment === 'full' ? 'w-full' : ''}
                  onOpenForm={(formId, title) => setModalForm({ formId, title })}
                />
              </div>
            );
          }

          return (
            <div
              key={`form-${segment.referenceId}-${index}`}
              className={
                segment.alignment === 'full'
                  ? 'my-6 w-full'
                  : `my-6 max-w-xl ${
                      segment.alignment === 'center'
                        ? 'mx-auto'
                        : segment.alignment === 'right'
                        ? 'ml-auto'
                        : 'mr-auto'
                    }`
              }
            >
              <RuntimeEmbeddedForm formCodeOrId={segment.referenceId} workspace={workspace} />
            </div>
          );
        })}
      </div>

      {modalForm && (
        <RuntimeCtaFormModal
          formId={modalForm.formId}
          title={modalForm.title}
          workspace={workspace}
          onClose={() => setModalForm(null)}
        />
      )}
    </>
  );
};
