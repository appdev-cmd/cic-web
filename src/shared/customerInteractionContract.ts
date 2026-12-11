export const SYSTEM_FORM_IDS = {
  homeConsultation: 'form_home_consultation',
  homeContact: 'form_home_contact',
  contactRequest: 'form_contact_request',
  productQuote: 'form_baogia_sanpham',
  productBuy: 'form_dangky_mua',
  productTrial: 'form_taive_dungthu',
  serviceConsultation: 'form_tuvan_dichvu',
  eventRegistration: 'form_dangky_sukien',
  newsletterSubscription: 'form_dangky_bantin',
} as const;

export const SYSTEM_CTA_IDS = {
  exploreProducts: 'cta_explore_products',
  aboutCic: 'cta_about_cic',
  contact: 'cta_contact',
  homeContact: 'cta_lienhe_trangchu',
  serviceConsultation: 'cta_tuvan_dichvu',
  productQuote: 'cta_baogia_sanpham',
  productBuy: 'cta_mua_sanpham',
  productTrial: 'cta_taive_dungthu',
  eventRegistration: 'cta_dangky_sukien',
  projectConsultation: 'cta_tuvan_duan',
  newsletterSubscribe: 'cta_dangky_bantin',
} as const;

export const DEFAULT_PROFILE_FLIPBOOK_HREF = {
  vi: '/flipbook/ho-so-nang-luc',
  en: '/en/flipbook/company-profile',
} as const;

export type CustomerInteractionOrigin = 'system' | 'custom';
export type CustomerInteractionEmbed = 'cta' | 'form';
export type CustomerInteractionPlacement =
  | 'fixed_section'
  | 'rich_text'
  | 'cta_action';

export interface CustomerInteractionGovernance {
  origin: CustomerInteractionOrigin;
  allowedPlacements: CustomerInteractionPlacement[];
  fixedPlacementKeys?: string[];
}

export interface ConsultationModalSourceContext {
  formId?: string;
  formName?: string;
  ctaId?: string;
  ctaName?: string;
  placementKey?: string;
  pageType?: string;
  pageId?: string;
}

export interface CustomerInteractionSubmissionSource {
  pageType: string;
  pageId: string;
  pageUrl: string;
  pageTitle: string;
  placementKey?: string;
  ctaId?: string;
  ctaName?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmTerm?: string;
  utmContent?: string;
  referrer?: string;
}

export interface CustomerInteractionSubmissionInput {
  formId: string;
  formName: string;
  values: Record<string, unknown>;
  source: CustomerInteractionSubmissionSource;
}

export interface CustomerInteractionSubmissionResult {
  requestId: string;
  submittedAt: string;
}

export interface CustomerInteractionSubmissionGateway {
  submit(input: CustomerInteractionSubmissionInput): Promise<CustomerInteractionSubmissionResult>;
}
