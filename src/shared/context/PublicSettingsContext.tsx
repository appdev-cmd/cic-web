'use client';

import React, { createContext, useContext } from 'react';
import type { PublicSystemSettings } from '@/shared/types/publicSettings';

export interface PublicSettingsContextValue {
  settings?: PublicSystemSettings;
  brandLogoUrl: string;
  brandDarkLogoUrl: string;
  siteName: string;
}

const PublicSettingsContext = createContext<PublicSettingsContextValue>({
  settings: undefined,
  brandLogoUrl: '',
  brandDarkLogoUrl: '',
  siteName: 'CIC Technology',
});

export function PublicSettingsProvider({
  settings,
  children,
}: Readonly<{
  settings?: PublicSystemSettings;
  children: React.ReactNode;
}>) {
  const values = settings?.values ?? {};
  const brandLogoUrl = (values.logo || values.logo_white || '').trim();
  const brandDarkLogoUrl = (values.logo_white || values.logo || '').trim();
  const siteName = (values.site_name || 'CIC Technology').trim();

  return (
    <PublicSettingsContext.Provider
      value={{
        settings,
        brandLogoUrl,
        brandDarkLogoUrl,
        siteName,
      }}
    >
      {children}
    </PublicSettingsContext.Provider>
  );
}

export function usePublicSettings(): PublicSettingsContextValue {
  return useContext(PublicSettingsContext);
}
