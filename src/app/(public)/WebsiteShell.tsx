'use client';

import { useState, useEffect, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import { Phone, Facebook, Linkedin, Bot, X, Headphones } from 'lucide-react';
import { ZaloIcon } from '@/shared/components/Icons';
import { ConsultationModal } from '@/web/components/ConsultationModal';
import { ChatbotWidget } from '@/web/components/ChatbotWidget';
import { Constellation } from '@/web/components/Constellation';
import { Footer } from '@/web/components/Footer';
import { Header } from '@/web/components/Header';
import { PublicRouteProgressBar } from '@/web/components/PublicRouteProgressBar';
import { ScrollToTopButton } from '@/web/components/ScrollToTopButton';
import type { PublicSystemSettings } from '@/features/system-settings/domain/model';
import type { NavigationDataResult } from '@/web/features/navigation/navigationData';
import { I18nProvider, type Locale } from '@/shared/i18n';
import { MotionProvider } from '@/shared/motion';
import { PublicSettingsProvider } from '@/shared/context/PublicSettingsContext';
import { captureAttribution } from '@/shared/lib/analytics';

export function WebsiteShell({
  children,
  settings: initialSettings,
  navigation: initialNavigation,
  settingsMap,
  navigationMap,
}: Readonly<{
  children: ReactNode;
  settings?: PublicSystemSettings;
  navigation?: NavigationDataResult;
  settingsMap?: { vi: PublicSystemSettings; en: PublicSystemSettings };
  navigationMap?: { vi: NavigationDataResult; en: NavigationDataResult };
}>) {
  const pathname = usePathname();
  const router = useRouter();
  const [isConsultationOpen, setIsConsultationOpen] = useState(false);
  const [isChatbotOpen, setIsChatbotOpen] = useState(false);
  const [isFloatingExpanded, setIsFloatingExpanded] = useState(false);

  useEffect(() => {
    captureAttribution();
  }, [pathname]);

  const locale: Locale = pathname?.startsWith('/en') ? 'en' : 'vi';
  const settings = (locale === 'en' ? settingsMap?.en : settingsMap?.vi) ?? initialSettings ?? settingsMap?.vi;
  const navigation = (locale === 'en' ? navigationMap?.en : navigationMap?.vi) ?? initialNavigation ?? navigationMap?.vi;

  const navigate = (href: string) => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('public-route-start'));
    }
    router.push(href);
  };
  const headerVariant = pathname === '/' || pathname === '/en' ? 'overlay' : 'solid';
  const telTrimmed = settings?.values?.tel?.trim() || '';
  const hotline = telTrimmed || undefined;
  const zaloUrl = settings?.values?.zalo_url || (telTrimmed ? `https://zalo.me/${telTrimmed.replace(/\D/g, '')}` : '');
  const facebookUrl = settings?.values?.facebook || '';
  const linkedinUrl = settings?.values?.linkedin_url || '';

  return (
    <I18nProvider locale={locale}>
      <MotionProvider enabled={true}>
      <PublicSettingsProvider settings={settings}>
      <div className="public-shell min-h-screen bg-white text-slate-900 relative selection:bg-orange-500 selection:text-white">
        <PublicRouteProgressBar />
        {/* Interactive Background Engine (Chỉ hiển thị tại Trang Chủ) */}
        {(pathname === '/' || pathname === '/en') && (
        <div className="fixed inset-0 z-0 pointer-events-none opacity-100">
          <Constellation
            density={16000}
            lineDistance={160}
            lineOpacity={0.18}
            particleColor="rgba(234, 88, 12, 0.22)"
            lineColor="rgba(234, 88, 12, "
          />
        </div>
      )}

      {/* Floating Contact Bar with 5 items & Speed-Dial Toggle */}
      <div className="fixed right-4 sm:right-6 bottom-6 z-[100] flex flex-col items-end gap-3">
        <AnimatePresence>
          {isFloatingExpanded && (
            <motion.div
              initial={{ opacity: 0, y: 15, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 15, scale: 0.9 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col gap-2.5 items-end mb-1"
            >
              {[
                { 
                  id: 'chatbot',
                  icon: <Bot size={24} className="text-white" />, 
                  label: locale === 'en' ? `${settings?.values?.site_name || 'CIC'} AI Assistant` : `Trợ lý AI ${settings?.values?.site_name || 'CIC'}`, 
                  color: 'bg-slate-900 hover:bg-slate-800 border-2 border-orange-500 shadow-orange-500/30', 
                  onClick: () => setIsChatbotOpen(prev => !prev)
                },
                ...(hotline
                  ? [{ 
                      id: 'hotline',
                      icon: <Phone size={22} className="animate-pulse text-white" />, 
                      label: `Hotline: ${hotline.split(/(?:\s*[/;|,]\s*|\s+[-–—]\s+)/)[0]?.trim() || hotline}`,
                      color: 'bg-orange-600 hover:bg-orange-500 shadow-orange-600/20', 
                      link: `tel:${(hotline.split(/(?:\s*[/;|,]\s*|\s+[-–—]\s+)/)[0] || hotline).replace(/\D/g, '')}`
                    }]
                  : []),
                ...(zaloUrl
                  ? [{ 
                      id: 'zalo',
                      icon: <ZaloIcon size={24} />, 
                      label: hotline ? `Zalo: ${hotline}` : 'Zalo OA', 
                      color: 'bg-[#0068FF] hover:bg-[#0052cc] shadow-blue-500/20', 
                      link: zaloUrl 
                    }]
                  : []),
                ...(facebookUrl
                  ? [{ 
                      id: 'fb',
                      icon: <Facebook size={22} className="text-white" />, 
                      label: locale === 'en' ? 'Official Facebook' : 'Fanpage Facebook', 
                      color: 'bg-[#1877F2] hover:bg-[#1566d2] shadow-blue-600/20', 
                      link: facebookUrl
                    }]
                  : []),
                ...(linkedinUrl
                  ? [{ 
                      id: 'linkedin',
                      icon: <Linkedin size={22} className="text-white" />, 
                      label: 'LinkedIn', 
                      color: 'bg-[#0A66C2] hover:bg-[#084e96] shadow-blue-700/20', 
                      link: linkedinUrl 
                    }]
                  : []),
              ].map((item, i) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, x: 15 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04 }}
                  whileHover={{ scale: 1.08, x: -2 }}
                  className="relative group flex items-center"
                >
                  {item.onClick ? (
                    <button
                      type="button"
                      onClick={item.onClick}
                      className={`${item.color} text-white w-12 h-12 sm:w-13 sm:h-13 rounded-full flex items-center justify-center shadow-lg transition-all cursor-pointer relative`}
                    >
                      {item.icon}
                      {item.id === 'chatbot' && (
                        <span className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-orange-500 rounded-full border-2 border-slate-900 animate-ping" />
                      )}
                    </button>
                  ) : (
                    <a 
                      href={item.link}
                      target="_blank"
                      rel="noreferrer"
                      className={`${item.color} text-white w-12 h-12 sm:w-13 sm:h-13 rounded-full flex items-center justify-center shadow-lg transition-all`}
                    >
                      {item.icon}
                    </a>
                  )}
                  
                  {/* Floating Label / Tooltip */}
                  <span className="absolute right-full top-1/2 -translate-y-1/2 mr-3 px-3 py-1.5 bg-white/95 backdrop-blur-md text-slate-800 text-xs font-semibold rounded-xl shadow-xl opacity-0 group-hover:opacity-100 transition-all duration-200 pointer-events-none whitespace-nowrap border border-slate-200/80">
                    {item.label}
                  </span>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Shared Scroll-to-Top Button (auto-hides when Speed-Dial or Chatbot is open) */}
        <ScrollToTopButton hidden={isFloatingExpanded || isChatbotOpen} locale={locale} />

        {/* Master FAB Trigger Button */}
        <motion.button
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.94 }}
          onClick={() => setIsFloatingExpanded(!isFloatingExpanded)}
          className="relative group cursor-pointer focus:outline-none"
        >
          {isFloatingExpanded ? (
            /* Collapsing Action Trigger */
            <div className="w-12 h-12 sm:w-13 sm:h-13 rounded-full bg-transparent hover:bg-orange-500/10 text-orange-600 border-2 border-orange-500 shadow-lg shadow-orange-500/20 backdrop-blur-md flex items-center justify-center transition-all">
              <motion.div
                initial={{ rotate: -90, scale: 0.8 }}
                animate={{ rotate: 0, scale: 1 }}
                transition={{ duration: 0.2 }}
              >
                <X className="w-6 h-6 text-orange-600 transition-colors" />
              </motion.div>
              <span className="absolute right-full top-1/2 -translate-y-1/2 mr-3 px-3 py-1.5 bg-slate-900/80 backdrop-blur-md text-white text-xs font-semibold rounded-xl shadow-xl opacity-0 group-hover:opacity-100 transition-all duration-200 pointer-events-none whitespace-nowrap border border-slate-700/50">
                {locale === 'en' ? 'Collapse shortcuts' : 'Thu gọn tiện ích'}
              </span>
            </div>
          ) : (
            /* Expanding Action Trigger (When Collapsed / Closed) - Original Gradient */
            <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-full bg-gradient-to-r from-orange-600 via-orange-500 to-amber-500 hover:from-orange-700 hover:to-amber-600 text-white shadow-xl shadow-orange-500/30 flex items-center justify-center relative transition-all">
              <motion.div
                initial={{ rotate: 90, scale: 0.8 }}
                animate={{ rotate: 0, scale: 1 }}
                transition={{ duration: 0.2 }}
                className="flex items-center justify-center text-white"
              >
                <Headphones className="w-6 h-6" />
              </motion.div>

              {/* Tooltip */}
              <span className="absolute right-full top-1/2 -translate-y-1/2 mr-3 px-3.5 py-2 bg-white/95 backdrop-blur-md text-slate-900 text-xs font-bold rounded-xl shadow-xl opacity-0 group-hover:opacity-100 transition-all duration-200 pointer-events-none whitespace-nowrap border border-slate-200">
                {locale === 'en' ? 'Open shortcuts & AI Assistant' : 'Mở tiện ích & AI Chatbot'}
              </span>
            </div>
          )}
        </motion.button>
      </div>

      <Header
        variant={headerVariant}
        pathname={pathname}
        onNavigate={navigate}
        onOpenConsultation={() => setIsConsultationOpen(true)}
        settings={settings}
        navigation={navigation}
      />
      <main className="public-shell-content" data-header-variant={headerVariant}>{children}</main>
      <Footer onNavigate={navigate} settings={settings} navigation={navigation} />
      <ConsultationModal
        isOpen={isConsultationOpen}
        onClose={() => setIsConsultationOpen(false)}
        hotline={hotline}
      />

      {/* Interactive AI Chatbot Widget */}
      <ChatbotWidget
        isOpen={isChatbotOpen}
        onClose={() => setIsChatbotOpen(false)}
        onOpenConsultation={() => setIsConsultationOpen(true)}
        onNavigateView={(view) => {
          navigate(locale === 'en' ? `/en/${view}` : `/${view}`);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNavigateHref={(href) => {
          navigate(href);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        currentPath={pathname}
        hotline={hotline}
        email={settings?.values?.public_email || settings?.values?.admin_email || 'info@cic.com.vn'}
        address={settings?.branches?.find((b) => b.isHeadOffice)?.address || settings?.values?.address || (locale === 'en' ? '4th Floor, VG Building, 235 Nguyen Trai, Thanh Xuan, Hanoi, Vietnam' : 'Tầng 4, Tòa nhà VG Building, 235 Nguyễn Trãi, Thanh Xuân, Hà Nội')}
      />
      </div>
      </PublicSettingsProvider>
      </MotionProvider>
    </I18nProvider>
  );
}
