import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { CmsToastProvider } from '@/cms/context/CmsToastContext';

export const metadata: Metadata = {
  title: 'CMS CIC Technology',
  robots: { index: false, follow: false },
};

const cmsThemeInitScript = `(function(){try{var s=localStorage.getItem('cms_theme');var d=s!==null?s==='dark':(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);}catch(e){}})();`;

export default function CmsFoundationLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: cmsThemeInitScript }} />
      <CmsToastProvider>
        <div className="cms-shell min-h-screen bg-[var(--token-color-surface-card)] text-[var(--token-color-text-primary)]">
          {children}
        </div>
      </CmsToastProvider>
    </>
  );
}
