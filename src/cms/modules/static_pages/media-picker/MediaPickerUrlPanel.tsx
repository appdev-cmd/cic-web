import React, { useMemo, useState } from 'react';
import { AlertCircle, Link2, PlayCircle, X } from 'lucide-react';
import { normalizeMediaUrl } from '@/shared/lib/content';
import { resolveAllowedVideoEmbedSrc } from '@/shared/lib/rich-text-embeds';
import { DIRECT_VIDEO_REGEX } from './mediaPickerUtils';

interface MediaPickerUrlPanelProps {
  externalUrl: string;
  urlError: string;
  onChangeUrl: (value: string) => void;
  onSubmit: () => void;
}

export const MediaPickerUrlPanel: React.FC<MediaPickerUrlPanelProps> = ({
  externalUrl,
  urlError,
  onChangeUrl,
  onSubmit,
}) => {
  const [previewImgBroken, setPreviewImgBroken] = useState(false);

  const trimmedExternalUrl = externalUrl.trim();
  const detectedEmbedSrc = useMemo(
    () => (trimmedExternalUrl ? resolveAllowedVideoEmbedSrc(trimmedExternalUrl) : null),
    [trimmedExternalUrl]
  );
  const isDirectVideo = useMemo(
    () => Boolean(trimmedExternalUrl && !detectedEmbedSrc && DIRECT_VIDEO_REGEX.test(trimmedExternalUrl)),
    [trimmedExternalUrl, detectedEmbedSrc]
  );
  const previewImageSrc = useMemo(() => {
    if (!trimmedExternalUrl || detectedEmbedSrc || isDirectVideo) return '';
    if (/^(https?:\/\/|\/)/i.test(trimmedExternalUrl)) {
      return normalizeMediaUrl(trimmedExternalUrl);
    }
    return '';
  }, [trimmedExternalUrl, detectedEmbedSrc, isDirectVideo]);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-5 space-y-4">
      <div className="space-y-2">
        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
          Đường dẫn ảnh hoặc Video (URL)
        </label>
        <div className="relative">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
            <Link2 className="h-4 w-4" />
          </div>
          <input
            type="url"
            value={externalUrl}
            onChange={(e) => {
              onChangeUrl(e.target.value);
              setPreviewImgBroken(false);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                onSubmit();
              }
            }}
            placeholder="https://www.cic.com.vn/images/... hoặc https://www.youtube.com/watch?v=..."
            className="min-h-11 w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-10 text-sm outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          {externalUrl && (
            <button
              type="button"
              onClick={() => {
                onChangeUrl('');
                setPreviewImgBroken(false);
              }}
              aria-label="Xóa đường dẫn"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          Hỗ trợ link ảnh trực tiếp (<code>.jpg</code>, <code>.png</code>, <code>.webp</code>,{' '}
          <code>/images/...</code>), link video <strong>YouTube / Vimeo</strong> hoặc file <code>.mp4</code>.
        </p>
        {urlError && (
          <p className="flex items-center gap-1.5 text-xs font-semibold text-red-600" role="alert">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{urlError}</span>
          </p>
        )}
      </div>

      {/* Live Media Preview */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/40">
        <div className="mb-2.5 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
            Xem trước trực tiếp
          </span>
          {detectedEmbedSrc && (
            <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[11px] font-bold text-red-600">
              <PlayCircle className="h-3.5 w-3.5" />
              Video YouTube / Vimeo
            </span>
          )}
          {isDirectVideo && (
            <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-600">
              <PlayCircle className="h-3.5 w-3.5" />
              Video trực tiếp
            </span>
          )}
        </div>

        {detectedEmbedSrc ? (
          <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
            <iframe
              src={detectedEmbedSrc}
              title="Video preview"
              className="h-full w-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : isDirectVideo ? (
          <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
            <video src={trimmedExternalUrl} controls className="h-full w-full object-contain" />
          </div>
        ) : previewImageSrc && !previewImgBroken ? (
          <div className="flex max-h-72 items-center justify-center overflow-hidden rounded-xl bg-white p-2 dark:bg-slate-900">
            <img
              src={previewImageSrc}
              alt="Xem trước ảnh từ liên kết"
              onError={() => setPreviewImgBroken(true)}
              className="max-h-64 w-auto rounded-lg object-contain"
            />
          </div>
        ) : (
          <div className="flex h-44 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 text-center text-slate-400 dark:border-slate-700">
            <Link2 className="mb-2 h-8 w-8 opacity-40" />
            <p className="text-xs font-medium">
              {previewImgBroken
                ? 'Không tải được xem trước ảnh (vẫn có thể xác nhận nếu link hợp lệ).'
                : 'Dán đường dẫn ảnh hoặc link YouTube ở trên để xem trước.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
