import type { SettingsGroupId, SettingsLocale, SettingsValueType } from './settingsManifest';
import type { PublicBranch, PublicSystemSettings } from '@/shared/types/publicSettings';

export type CmsSettingItem = Readonly<{
  key: string;
  label: string;
  description: string;
  group: SettingsGroupId;
  type: SettingsValueType;
  bilingual: boolean;
  value: string;
  valueEn: string;
  publicReadable: boolean;
  maxLength: number;
}>;

export type CmsBranch = PublicBranch;

export type CmsSettingsData = Readonly<{
  siteName: string;
  domain: string;
  settings: readonly CmsSettingItem[];
  branches: Readonly<Record<SettingsLocale, readonly CmsBranch[]>>;
}>;

export type { PublicSystemSettings, SettingsGroupId, SettingsLocale };
