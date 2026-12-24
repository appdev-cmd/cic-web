'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  DEFAULT_CONTACT_PAGE_CONFIG,
  pickContactPageConfigView,
  type ContactPageConfigView,
} from '@/features/contact/domain/contactPageConfig';
import {
  productionRenderPolicy,
  type ContactPageModel,
  type PageRenderPolicy,
} from '@shared/page-content/models';
import { elementBindingRegistry, type ElementBindingRegistry } from '@shared/visual-editing/elementBindingRegistry';
import { useI18n } from '@/shared/i18n';
import { getPublicContactContentFromConfiguration } from '../../shared/configuration/publicWebsiteConfiguration';
import { Reveal } from '@shared/motion';
import { ContactHeroSection } from '../features/contact/ContactHeroSection';
import {
  ContactChannelsAndBranchesCard,
  type ContactSocialChannels,
} from '../features/contact/ContactChannelsAndBranchesCard';
import { ContactRequestFormCard } from '../features/contact/ContactRequestFormCard';

interface ContactViewProps {
  onNavigateHome?: () => void;
  content?: ContactPageModel;
  pageConfig?: ContactPageConfigView;
  socialChannels?: ContactSocialChannels;
  renderPolicy?: PageRenderPolicy;
  bindingRegistry?: ElementBindingRegistry;
}

export const ContactView = ({
  onNavigateHome,
  content: propContent,
  pageConfig: propPageConfig,
  socialChannels,
  renderPolicy = productionRenderPolicy,
  bindingRegistry = elementBindingRegistry,
}: ContactViewProps) => {
  const { locale } = useI18n();
  const isEn = locale === 'en';
  const content = propContent ?? getPublicContactContentFromConfiguration(isEn ? 'en' : 'vi');
  const pageConfig =
    propPageConfig ?? pickContactPageConfigView(DEFAULT_CONTACT_PAGE_CONFIG, isEn ? 'en' : 'vi');

  const branches = content.branches.branches;
  const [activeBranchId, setActiveBranchId] = useState(branches[0]?.id ?? '');
  const [selectedTopicKey, setSelectedTopicKey] = useState(
    pageConfig.defaultTopicKey || pageConfig.topics[0]?.key || 'solution',
  );

  const phoneInputRef = useRef<HTMLInputElement | null>(null);
  const formCardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(
      () => window.dispatchEvent(new CustomEvent('page-builder-dom-updated')),
      0,
    );
    return () => window.clearTimeout(timer);
  }, [activeBranchId]);

  const handleSelectIntent = (topicKey: string) => {
    setSelectedTopicKey(topicKey);
    const card = formCardRef.current;
    if (card) {
      const rect = card.getBoundingClientRect();
      if (rect.top < 72 || rect.top > window.innerHeight * 0.55) {
        card.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
    window.requestAnimationFrame(() => {
      phoneInputRef.current?.focus({ preventScroll: true });
    });
  };

  const activeBranch = branches.find((b) => b.id === activeBranchId) ?? branches[0];

  return (
    <div className="min-h-screen bg-slate-50/70 overflow-x-clip">
      <ContactHeroSection
        isEn={isEn}
        pageConfig={pageConfig}
        selectedTopicKey={selectedTopicKey}
        motionEnabled={renderPolicy.motionEnabled}
        onNavigateHome={onNavigateHome}
        onSelectIntent={handleSelectIntent}
      />

      <section className="py-10 md:py-12 pb-16">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-[1.12fr_1fr] gap-7 items-start">
            <Reveal
              trigger="mount"
              variant="left"
              distance="sm"
              delay={0.06}
              disabled={!renderPolicy.motionEnabled}
            >
              <ContactChannelsAndBranchesCard
                isEn={isEn}
                pageConfig={pageConfig}
                branches={branches}
                activeBranchId={activeBranchId}
                onSelectBranch={setActiveBranchId}
                socialChannels={socialChannels}
                motionEnabled={renderPolicy.motionEnabled}
                bindingRegistry={bindingRegistry}
              />
            </Reveal>

            <Reveal
              trigger="mount"
              variant="right"
              distance="sm"
              delay={0.12}
              disabled={!renderPolicy.motionEnabled}
            >
              <ContactRequestFormCard
                isEn={isEn}
                pageConfig={pageConfig}
                selectedTopicKey={selectedTopicKey}
                onSelectTopic={setSelectedTopicKey}
                activeBranchName={activeBranch?.name}
                phoneInputRef={phoneInputRef}
                formCardRef={formCardRef}
              />
            </Reveal>
          </div>
        </div>
      </section>
    </div>
  );
};
