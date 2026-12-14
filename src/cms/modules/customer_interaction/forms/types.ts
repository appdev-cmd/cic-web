// Form Module Types

import { BaseEntity, AnalyticsData, UsageLocation } from '../shared/types';
import { FieldType, FieldRoleType } from '../shared/constants/fieldTypes';
import { FormStatus } from '../shared/constants/statusTypes';
import type { CustomerInteractionGovernance } from '../../../../shared/customerInteractionContract';

export interface FieldValidation {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  min?: number;
  max?: number;
  customMessage?: string;
}

export interface FieldOption {
  value: string;
  label: string;
  order?: number;
}

export interface FileConfig {
  allowedTypes: string[];
  maxSize: number;
  maxFiles: number;
}

export interface FormField {
  id: string;
  fieldKey: string;
  label: string;
  fieldType: FieldType;
  roleType?: FieldRoleType;
  placeholder?: string;
  helpText?: string;
  validation: FieldValidation;
  options?: FieldOption[];
  fileConfig?: FileConfig;
  position: number;
  isRequired: boolean;
  isLocked: boolean;
}

export interface FormSubmitConfig {
  saveToDatabase: boolean;
  createCustomerRequest: boolean;
  sendAdminEmail: boolean;
  adminEmails: string[];
  sendConfirmationEmail: boolean;
  confirmationEmailTemplate?: string;
  adminEmailTemplate?: string;
  successMessage: string;
  submitButtonText?: string;
  redirectUrl?: string;
  allowFileDownload?: boolean;
  downloadFileId?: string;
  webhookUrl?: string;
  webhookHeaders?: Record<string, string>;
  crmSyncEnabled: boolean;
  crmConfig?: Record<string, any>;
}

import type { FormDestinationInput, FormDestinationEntity } from '@/features/forms/types';

export interface FormItem extends BaseEntity {
  adminName: string;
  title: string;
  description?: string;
  code: string;
  status: FormStatus;
  currentVersion: number;
  fields: FormField[];
  submitConfig: FormSubmitConfig;
  destinations?: FormDestinationEntity[];
  analytics: AnalyticsData;
  stats?: {
    submissions: number;
    submissions7d?: number;
    submissions30d?: number;
    lastSubmittedAt?: string | null;
    conversionRate: number;
  };
  usedByPages?: UsageLocation[];
  usedByCount?: number;
  governance: CustomerInteractionGovernance;
}

export interface FormFormData {
  adminName: string;
  title: string;
  description?: string;
  code: string;
  status: FormStatus;
  fields: FormField[];
  submitConfig: FormSubmitConfig;
  destinations?: FormDestinationInput[];
}

export type FormListTabType = 'all' | 'active' | 'draft' | 'archived';

export interface FormFilterState {
  searchQuery: string;
  status?: FormStatus;
  dateFrom?: string;
  dateTo?: string;
  sortBy?: 'newest' | 'oldest' | 'submissions' | 'conversionRate' | 'name';
  tab: FormListTabType;
}
