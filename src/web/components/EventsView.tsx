import React, { useState, useEffect, useMemo } from 'react';
import { AnimatePresence } from 'motion/react';
import { getEventsData } from '../features/events/eventsData';
import type { EventItem, EventRelatedNewsItem, Product } from '@shared/types';
import { EventListView } from '../features/events/components/list/EventListView';
import { EventDetailView } from '../features/events/components/detail/EventDetailView';
import { EventRegistrationView } from '../features/events/components/registration/EventRegistrationView';
import type { EventUrlFilters } from '../utils/catalogFilterUrl';
import { FEATURED_CONTENT_LIMITS } from '@/shared/featuredContentLimits';

export interface EventsViewProps {
  key?: string | number;
  initialEventId?: string | null;
  initialIsRegistering?: boolean;
  initialFilters?: EventUrlFilters;
  onNavigateHome?: () => void;
  onNavigateToList?: () => void;
  onNavigateToEvent?: (event: EventItem) => void;
  onNavigateToRegistration?: (event: EventItem) => void;
  onNavigateToService?: (serviceId: string) => void;
  onNavigateToProduct?: (productId: string) => void;
  onOpenConsultation?: () => void;
  previewEvent?: EventItem;
  events?: EventItem[];
  relatedProducts?: Product[];
  relatedNews?: EventRelatedNewsItem[];
}

export const EventsView: React.FC<EventsViewProps> = ({
  initialEventId,
  initialIsRegistering,
  initialFilters,
  onNavigateToList,
  onNavigateToEvent,
  onNavigateToRegistration,
  onNavigateToProduct,
  onOpenConsultation,
  previewEvent,
  events,
  relatedProducts,
  relatedNews,
}) => {
  const fallbackData = useMemo(getEventsData, []);
  const sourceEvents = events ?? fallbackData.events;
  const productsData = relatedProducts ?? fallbackData.relatedProducts;
  const eventsData = useMemo(
    () =>
      previewEvent
        ? [previewEvent, ...sourceEvents.filter((item) => item.id !== previewEvent.id)]
        : sourceEvents,
    [previewEvent, sourceEvents]
  );

  const initialFoundEvent = useMemo(() => {
    if (!initialEventId) return null;
    return eventsData.find((e) => e.id === initialEventId) ?? null;
  }, [initialEventId, eventsData]);

  // Navigation & views state
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(() => initialFoundEvent);
  const [registerEvent, setRegisterEvent] = useState<EventItem | null>(() => (initialIsRegistering ? initialFoundEvent : null));

  // Countdown timer for hero & detail view
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  // Handle initial event selection / registration view routing
  useEffect(() => {
    if (initialFoundEvent) {
      if (initialIsRegistering) {
        setRegisterEvent(initialFoundEvent);
        setSelectedEvent(initialFoundEvent);
      } else {
        setSelectedEvent(initialFoundEvent);
      }
    }
  }, [initialFoundEvent, initialIsRegistering]);

  // Khối nổi bật (Hero + Sub-featured): lấy các sự kiện Nổi bật theo đúng thứ tự user ghim trong CMS; nếu không có bài nổi bật nào thì lấy sự kiện sắp diễn ra / mới nhất
  const featuredEvents = useMemo(() => {
    if (eventsData.length === 0) return [];
    const pinned = eventsData
      .filter((e) => e.isFeatured)
      .sort((a, b) => {
        const ordA = a.ordering && a.ordering > 0 ? a.ordering : 999;
        const ordB = b.ordering && b.ordering > 0 ? b.ordering : 999;
        if (ordA !== ordB) return ordA - ordB;
        return new Date(b.startDate || 0).getTime() - new Date(a.startDate || 0).getTime();
      })
      .slice(0, FEATURED_CONTENT_LIMITS.event);
    if (pinned.length > 0) return pinned;

    const activeEvents = eventsData.filter((e) => e.status === 'upcoming' || e.status === 'ongoing');
    if (activeEvents.length > 0) return [activeEvents[0]];
    return [eventsData[0]];
  }, [eventsData]);

  const heroEvent = featuredEvents[0] ?? null;

  // Countdown timer effect
  useEffect(() => {
    const targetEvent = selectedEvent || heroEvent;
    if (!targetEvent || !targetEvent.startDate) return;

    const calculateTimeLeft = () => {
      const targetTime = new Date(targetEvent.startDate).getTime();
      if (isNaN(targetTime)) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return;
      }
      const difference = Math.max(0, targetTime - Date.now());
      let left = { days: 0, hours: 0, minutes: 0, seconds: 0 };

      if (difference > 0) {
        left = {
          days: Math.floor(difference / (1000 * 60 * 60 * 24)),
          hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
          minutes: Math.floor((difference / 1000 / 60) % 60),
          seconds: Math.floor((difference / 1000) % 60),
        };
      }
      setTimeLeft(left);
    };

    calculateTimeLeft();
    const interval = setInterval(calculateTimeLeft, 1000);
    return () => clearInterval(interval);
  }, [selectedEvent, heroEvent]);

  const handleOpenRegistration = (evt: EventItem) => {
    if (evt.registrationUrl) {
      window.open(evt.registrationUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    if (!previewEvent && onNavigateToRegistration) {
      onNavigateToRegistration(evt);
      return;
    }
    setRegisterEvent(evt);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="pt-8 pb-10 sm:pb-12 relative min-h-screen bg-[#F5F6F8] text-slate-900 font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <AnimatePresence mode="wait">
          {registerEvent ? (
            <EventRegistrationView
              event={registerEvent}
              fromDetail={Boolean(selectedEvent)}
              onCancel={() => {
                setRegisterEvent(null);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          ) : selectedEvent ? (
            <EventDetailView
              event={selectedEvent}
              eventsData={eventsData}
              productsData={productsData}
              relatedNews={relatedNews}
              timeLeft={timeLeft}
              useDirectRegistrationLink={!previewEvent}
              onBack={() => {
                if (onNavigateToList) {
                  onNavigateToList();
                } else {
                  setSelectedEvent(null);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              onSelectEvent={(evt) => {
                if (onNavigateToEvent) {
                  onNavigateToEvent(evt);
                } else {
                  setSelectedEvent(evt);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              onOpenRegistration={handleOpenRegistration}
              onNavigateToProduct={onNavigateToProduct}
            />
          ) : (
            <EventListView
              eventsData={eventsData}
              heroEvent={heroEvent}
              featuredEvents={featuredEvents}
              timeLeft={timeLeft}
              initialFilters={initialFilters}
              syncUrl={!previewEvent && !selectedEvent && !registerEvent}
              useDirectRegistrationLink={!previewEvent}
              onSelectEvent={(evt) => {
                if (onNavigateToEvent) {
                  onNavigateToEvent(evt);
                } else {
                  setSelectedEvent(evt);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              onOpenRegistration={handleOpenRegistration}
              onOpenConsultation={onOpenConsultation}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
