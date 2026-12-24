'use client';

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowUpRight, Mail, MapPin, MessageCircle, Phone, Smartphone } from 'lucide-react';
import type { ContactPageConfigView } from '@/features/contact/domain/contactPageConfig';
import type { ContactBranchModel } from '@shared/page-content/models';
import { SECTION_ANCHOR_IDS } from '@/shared/sectionAnchors';
import { bindElement, type BoundElementProps } from '@shared/visual-editing/bindElement';
import type { ElementBindingRegistry } from '@shared/visual-editing/elementBindingRegistry';
import { createCollectionItemPath, createElementBinding } from '@shared/visual-editing/elementBindingTypes';
import { CIC_EASE, MOTION_DURATION } from '@shared/motion';
import { sanitizeHref } from '@/shared/lib/sanitize';
import { buildBranchGoogleMapsDirectionsUrl, parsePhoneNumbers } from '@/web/utils/contactLinks';

function bindEl<T extends Element>(
  registry: ElementBindingRegistry,
  binding: ReturnType<typeof createElementBinding>,
): BoundElementProps<T> {
  return bindElement<T>(binding, registry);
}

export interface ContactSocialChannels {
  zaloUrl?: string;
  hotline?: string;
  hotline2?: string;
  publicEmail?: string;
}

interface ContactChannelsAndBranchesCardProps {
  isEn: boolean;
  pageConfig: ContactPageConfigView;
  branches: readonly ContactBranchModel[];
  activeBranchId: string;
  onSelectBranch: (id: string) => void;
  socialChannels?: ContactSocialChannels;
  motionEnabled: boolean;
  bindingRegistry: ElementBindingRegistry;
}

function getShortBranchLabel(name: string): string {
  const lower = name.toLowerCase();
  if (lower.includes('hà nội') || lower.includes('hanoi') || lower.includes('ha noi')) {
    return lower.includes('hanoi') || lower.includes('ha noi') ? 'Hanoi' : 'Hà Nội';
  }
  if (lower.includes('hồ chí minh') || lower.includes('ho chi minh') || lower.includes('tp.hcm') || lower.includes('hcm')) {
    return lower.includes('ho chi minh') ? 'HCMC' : 'TP. HCM';
  }
  return name;
}

export function ContactChannelsAndBranchesCard({
  isEn,
  pageConfig,
  branches,
  activeBranchId,
  onSelectBranch,
  socialChannels,
  motionEnabled,
  bindingRegistry,
}: ContactChannelsAndBranchesCardProps) {
  const activeBranch = branches.find((b) => b.id === activeBranchId) ?? branches[0];
  const activeBranchPath = activeBranch
    ? createCollectionItemPath('branches', activeBranch.id)
    : 'branches.unresolved';

  const headOffice = branches[0];
  const secondaryBranch = branches[1];

  const primaryPhones = parsePhoneNumbers(headOffice?.phone || socialChannels?.hotline);
  const secondaryPhones = parsePhoneNumbers(secondaryBranch?.phone || socialChannels?.hotline2);
  const primaryPhone = primaryPhones[0];
  const secondaryPhone = secondaryPhones[0] ?? primaryPhones[1];

  const emailAddress =
    socialChannels?.publicEmail?.trim() || headOffice?.email?.trim() || 'info@cic.com.vn';
  const zaloHref = sanitizeHref(socialChannels?.zaloUrl?.trim() || 'https://zalo.me/1727624419140352798');

  const activePhones = parsePhoneNumbers(activeBranch?.phone);
  const extraPhones = activePhones.slice(1).map((p) => p.display).join(' · ');
  const activeMapHref = activeBranch
    ? buildBranchGoogleMapsDirectionsUrl({
        mapEmbedUrl: activeBranch.mapUrl,
        mapSearchQuery: activeBranch.searchQuery,
        address: activeBranch.address,
      })
    : '';

  return (
    <div className="bg-white border border-slate-200 rounded-[10px] p-6 sm:p-7 shadow-sm space-y-6">
      {/* BLOCK 1: Direct Channels */}
      <div>
        <h2 className="flex items-center gap-2.5 text-[15px] font-black uppercase tracking-tight text-slate-950 mb-4">
          <span className="w-[5px] h-[18px] rounded-[2px] bg-orange-600 shrink-0" aria-hidden="true" />
          <span>{pageConfig.channelsTitle}</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <a
            href={zaloHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 p-3.5 rounded-[8px] bg-orange-50/75 border border-orange-200 hover:bg-orange-50 hover:border-orange-500 transition-all hover:-translate-y-0.5"
          >
            <span className="w-10 h-10 rounded-[8px] bg-orange-600 text-white flex items-center justify-center shrink-0">
              <MessageCircle size={19} />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-bold text-slate-950 truncate">
                {pageConfig.zaloTitle}
              </span>
              <span className="block text-xs text-slate-600 truncate">
                {pageConfig.zaloSubtitle}
              </span>
            </span>
          </a>

          {primaryPhone && (
            <a
              href={primaryPhone.telHref}
              className="flex items-center gap-3 p-3.5 rounded-[8px] bg-slate-50/90 border border-slate-200 hover:bg-orange-50/50 hover:border-orange-300 transition-all hover:-translate-y-0.5"
            >
              <span className="w-10 h-10 rounded-[8px] bg-orange-50 border border-orange-100 text-orange-600 flex items-center justify-center shrink-0">
                <Phone size={18} />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold text-slate-950 truncate">
                  {primaryPhone.display}
                </span>
                <span className="block text-xs text-slate-500 truncate">
                  {headOffice?.name || (isEn ? 'Head Office Hotline' : 'Hotline Hà Nội')}
                </span>
              </span>
            </a>
          )}

          {secondaryPhone && (
            <a
              href={secondaryPhone.telHref}
              className="flex items-center gap-3 p-3.5 rounded-[8px] bg-slate-50/90 border border-slate-200 hover:bg-orange-50/50 hover:border-orange-300 transition-all hover:-translate-y-0.5"
            >
              <span className="w-10 h-10 rounded-[8px] bg-orange-50 border border-orange-100 text-orange-600 flex items-center justify-center shrink-0">
                <Smartphone size={18} />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold text-slate-950 truncate">
                  {secondaryPhone.display}
                </span>
                <span className="block text-xs text-slate-500 truncate">
                  {secondaryBranch?.name || (isEn ? 'Support Hotline' : 'Hotline TP. Hồ Chí Minh')}
                </span>
              </span>
            </a>
          )}

          <a
            href={`mailto:${emailAddress}`}
            className="flex items-center gap-3 p-3.5 rounded-[8px] bg-slate-50/90 border border-slate-200 hover:bg-orange-50/50 hover:border-orange-300 transition-all hover:-translate-y-0.5"
          >
            <span className="w-10 h-10 rounded-[8px] bg-orange-50 border border-orange-100 text-orange-600 flex items-center justify-center shrink-0">
              <Mail size={18} />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-bold text-slate-950 truncate">{emailAddress}</span>
              <span className="block text-xs text-slate-500 truncate">{pageConfig.emailSubtitle}</span>
            </span>
          </a>
        </div>
      </div>

      <div className="h-px bg-slate-100" />

      {/* BLOCK 2: Branches & Compact Google Maps Bar */}
      <div
        id={SECTION_ANCHOR_IDS.contactBranches}
        {...bindEl(
          bindingRegistry,
          createElementBinding({
            sectionKey: 'contact.branches',
            elementPath: 'branches',
            semantic: 'collection',
            ownership: 'embedded',
            editable: false,
            collectionPath: 'branches',
          }),
        )}
        data-page-builder-section-key="contact.branches"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <h2 className="flex items-center gap-2.5 text-[15px] font-black uppercase tracking-tight text-slate-950">
            <span className="w-[5px] h-[18px] rounded-[2px] bg-orange-600 shrink-0" aria-hidden="true" />
            <span>{pageConfig.branchesTitle}</span>
          </h2>

          {branches.length > 1 && (
            <div className="inline-flex bg-slate-100 p-1 rounded-[8px] gap-0.5 self-start sm:self-auto">
              {branches.map((branch) => {
                const isActive = activeBranch?.id === branch.id;
                return (
                  <button
                    key={branch.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    data-page-builder-preview-control="true"
                    onClick={() => onSelectBranch(branch.id)}
                    className={`px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider rounded-[6px] transition-all cursor-pointer ${
                      isActive
                        ? 'bg-white text-slate-950 shadow-xs border border-slate-200/80'
                        : 'text-slate-500 hover:text-slate-900 border border-transparent'
                    }`}
                  >
                    {getShortBranchLabel(branch.name)}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {activeBranch && (
          <AnimatePresence mode="wait">
            <motion.div
              key={activeBranch.id}
              {...bindEl(
                bindingRegistry,
                createElementBinding({
                  sectionKey: 'contact.branches',
                  elementPath: activeBranchPath,
                  semantic: 'embedded-item',
                  ownership: 'embedded',
                  editable: false,
                  itemId: activeBranch.id,
                  collectionPath: 'branches',
                }),
              )}
              initial={motionEnabled ? { opacity: 0, y: 6 } : false}
              animate={{ opacity: 1, y: 0 }}
              exit={motionEnabled ? { opacity: 0, y: -6 } : undefined}
              transition={{ duration: motionEnabled ? MOTION_DURATION.fast : 0, ease: CIC_EASE }}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-[1.15fr_1fr] gap-5">
                <div>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    {isEn ? 'Office Address' : 'Địa chỉ văn phòng'}
                  </span>
                  <p className="text-[13.5px] font-medium text-slate-800 leading-relaxed">
                    {activeBranch.address}
                  </p>
                </div>

                <div>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    {isEn ? 'Working Hours & Contact' : 'Giờ làm việc & Liên hệ'}
                  </span>
                  <p className="text-[13.5px] font-medium text-slate-800 leading-relaxed">
                    {activeBranch.workingHours}
                  </p>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    {extraPhones && (
                      <span className="whitespace-nowrap">
                        {isEn ? 'Tel' : 'ĐT'}: {extraPhones}
                      </span>
                    )}
                    {activeBranch.fax && (
                      <span className="whitespace-nowrap">Fax: {activeBranch.fax}</span>
                    )}
                    {activeBranch.email && activeBranch.email !== emailAddress && (
                      <span className="break-all">{activeBranch.email}</span>
                    )}
                  </p>
                </div>
              </div>

              {/* Compact Google Maps Bar */}
              {activeMapHref && (
                <a
                  id={SECTION_ANCHOR_IDS.contactMap}
                  href={activeMapHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center gap-3.5 w-full px-4 py-3.5 rounded-[8px] bg-slate-50 border border-slate-200 hover:bg-orange-50/60 hover:border-orange-300 transition-colors"
                >
                  <span className="w-10 h-10 rounded-[8px] bg-orange-50 border border-orange-100 text-orange-600 flex items-center justify-center shrink-0">
                    <MapPin size={19} />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-[13.5px] font-bold text-slate-950 leading-snug">
                      {pageConfig.mapBarTitle}
                    </span>
                    <span className="block text-xs text-slate-500 truncate mt-0.5">
                      {activeBranch.address}
                    </span>
                  </span>
                  <ArrowUpRight
                    size={18}
                    className="text-slate-400 group-hover:text-orange-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0"
                  />
                </a>
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
