'use client';

import React, { useMemo } from 'react';
import { EventsView } from '@/web/components/EventsView';
import { CmsWebsitePreviewDialog } from '../../components/CmsWebsitePreviewDialog';
import { buildEventPreviewContext } from './eventPreviewMapper';
import type { EventItem, RelatedProductItem } from './types';

interface Props {
  isOpen: boolean;
  event: EventItem | null;
  allEvents?: EventItem[];
  relatedProducts?: RelatedProductItem[];
  onClose: () => void;
}

export const EventPreviewModal: React.FC<Props> = ({
  isOpen,
  event,
  allEvents = [],
  relatedProducts = [],
  onClose,
}) => {
  const ctx = useMemo(
    () => (event ? buildEventPreviewContext(event, allEvents, relatedProducts) : null),
    [event, allEvents, relatedProducts],
  );

  return (
    <CmsWebsitePreviewDialog
      isOpen={isOpen && Boolean(ctx)}
      title="Xem trước trên Website"
      subtitle={event ? `/su-kien/${event.alias || event.id}` : undefined}
      ariaLabel="Xem trước sự kiện"
      view="events"
      onClose={onClose}
    >
      {ctx && (
        <EventsView
          initialEventId={ctx.previewEvent.id}
          previewEvent={ctx.previewEvent}
          events={ctx.events}
          relatedProducts={ctx.products}
        />
      )}
    </CmsWebsitePreviewDialog>
  );
};
