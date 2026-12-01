import type { SettingsScope, SettingsValueType } from './settingsManifest';
import type { PublicBranch, PublicSystemSettings } from '@/shared/types/publicSettings';

export type CmsSettingsScopeId = 'site_cic' | 'site_english' | 'site_enjicad';
export type CmsSettingsScope = Readonly<{ id: CmsSettingsScopeId; locale: SettingsScope; name: string; domain: string }>;
export type CmsSettingItem = Readonly<{ key: string; label: string; description: string; group: 'branding' | 'seo' | 'company' | 'footer_social' | 'measurement'; type: SettingsValueType; value: string; publicReadable: boolean; maxLength: number }>;
export type CmsBranch = PublicBranch;
export type CmsSettingsWorkspace = Readonly<{ scope: CmsSettingsScope; settings: readonly CmsSettingItem[]; branches: readonly CmsBranch[] }>;
export type CmsSettingsData = Readonly<{ workspaces: readonly CmsSettingsWorkspace[] }>;
export type { PublicSystemSettings };
