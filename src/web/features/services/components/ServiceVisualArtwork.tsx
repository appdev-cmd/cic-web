'use client';

import type {
  IsometricSlabItem,
  ServiceVisualPreset,
} from '@/features/services/domain/serviceLandingContract';
import { IsometricStackArtwork } from './IsometricStackArtwork';
import { AiArtwork, DigitalArtwork } from './ServiceVisualArtworkExtras';

interface ServiceVisualArtworkProps {
  preset: ServiceVisualPreset;
  image?: string;
  alt?: string;
  label?: string;
  infoCaption?: string;
  infoTitle?: string;
  miniTags?: string[];
  isometricHeaderLeft?: string;
  isometricHeaderRight?: string;
  isometricSlabs?: IsometricSlabItem[];
  compact?: boolean;
  isEn?: boolean;
}

export function ServiceVisualArtwork({
  preset,
  image,
  alt = '',
  label,
  infoCaption,
  infoTitle,
  miniTags,
  isometricHeaderLeft,
  isometricHeaderRight,
  isometricSlabs,
  compact = false,
  isEn = false,
}: ServiceVisualArtworkProps) {
  const cleanImage = image?.trim() || '';

  if (preset === 'image') {
    return (
      <div className={`relative w-full overflow-hidden ${compact ? 'h-full min-h-[240px]' : 'aspect-[4/3] rounded-[10px] border border-slate-700/80 shadow-xl'} bg-slate-900`}>
        {cleanImage ? (
          <img
            src={cleanImage}
            alt={alt}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-[linear-gradient(rgba(148,163,184,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.08)_1px,transparent_1px)] bg-[size:32px_32px] text-slate-400 text-xs font-bold uppercase tracking-widest">
            CIC Services
          </div>
        )}
      </div>
    );
  }

  if (preset === 'bim') {
    const imgSrc = cleanImage || '/images/services/landing/kix-sp9deagm12vz.jpg';
    const tags = miniTags && miniTags.length > 0 ? miniTags : ['3D', '4D', '5D', '6D'];
    return (
      <div className={`relative border border-slate-700/80 rounded-[9px] bg-[#0f2342] text-white shadow-[16px_20px_0_rgba(11,27,54,0.45)] ${compact ? 'p-2.5 w-full max-w-[300px]' : 'p-4 pt-12 lg:[transform:perspective(1000px)_rotateY(-7deg)_rotateX(2deg)]'}`}>
        {!compact && (
          <span className="absolute left-5 top-4 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-300">
            {label || 'BIM / DIGITAL TWIN'}
          </span>
        )}
        <img
          src={imgSrc}
          alt={alt || (isEn ? 'BIM model in Digital Twins solution' : 'Mô hình BIM trong giải pháp Digital Twins')}
          referrerPolicy="no-referrer"
          className={`w-full object-cover rounded-[8px] block ${compact ? 'h-[126px]' : 'aspect-[3/2]'}`}
        />
        <div className={`flex flex-wrap items-center justify-between gap-2 ${compact ? 'pt-2 px-0.5' : 'pt-4 px-1.5 pb-1'}`}>
          <div className="min-w-0">
            <span className={`block font-semibold text-slate-300 ${compact ? 'text-[10px]' : 'text-[11px]'}`}>
              {infoCaption || (isEn ? 'Project Data' : 'Dữ liệu công trình')}
            </span>
            <strong className={`block font-bold tracking-[-0.02em] leading-snug text-white truncate ${compact ? 'text-xs' : 'text-lg'}`}>
              {infoTitle || (isEn ? 'One Environment. Connected Workflows.' : 'Một môi trường. Nhiều kết nối.')}
            </strong>
          </div>
          <div className="flex gap-1 shrink-0">
            {tags.slice(0, 4).map((tag) => (
              <b
                key={tag}
                className={`border border-orange-500/40 bg-orange-500/10 rounded-[5px] font-bold tracking-wider leading-none text-orange-300 ${compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1 text-[11px]'}`}
              >
                {tag}
              </b>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (preset === 'cost') {
    const heights = ['42%', '67%', '53%', '84%', '72%', '96%'];
    return (
      <div className={`relative border border-slate-700/80 bg-[#0f2342] text-white rounded-[10px] shadow-[12px_14px_0_rgba(15,23,42,0.45)] ${compact ? 'p-4 w-full max-w-[360px]' : 'px-6 pt-14 pb-6'}`}>
        {!compact && (
          <span className="absolute left-6 top-5 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-300">
            {label || 'CONSTRUCTION ECONOMICS'}
          </span>
        )}
        <div className={`flex items-center justify-between border-b border-slate-700 ${compact ? 'pb-2.5 text-sm' : 'pb-4 text-lg'} font-bold`}>
          <span>{isEn ? 'Cost Database' : 'Hệ dữ liệu chi phí'}</span>
          <svg className="w-6 h-6 text-orange-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 17V7m5 10V4m5 13v-6m5 6V2M2 21h20" />
          </svg>
        </div>
        <div className={`flex items-center gap-2 ${compact ? 'py-2.5' : 'py-4'} text-[11px] font-bold tracking-wider text-slate-300`}>
          <b className="text-orange-400 mr-auto">{isEn ? 'Unit Price' : 'Đơn giá'}</b>
          <span className="px-2 py-1 bg-slate-800 rounded-[6px]">{isEn ? 'Materials' : 'Vật liệu'}</span>
          <span className="px-2 py-1 bg-slate-800 rounded-[6px]">{isEn ? 'Labor' : 'Nhân công'}</span>
          <span className="px-2 py-1 bg-slate-800 rounded-[6px]">{isEn ? 'Equipment' : 'Ca máy'}</span>
        </div>
        <div
          className={`flex items-end gap-3 border-b border-slate-600 ${compact ? 'h-[86px]' : 'h-[150px]'}`}
          style={{ background: 'repeating-linear-gradient(to top, transparent 0 34px, rgba(148,163,184,0.18) 35px)' }}
        >
          {heights.map((h, i) => (
            <i
              key={i}
              style={{ height: h }}
              className={`flex-1 rounded-t-[4px] ${i % 2 === 0 ? 'bg-gradient-to-t from-orange-700 to-orange-500' : 'bg-gradient-to-t from-slate-800 to-slate-500'}`}
            />
          ))}
        </div>
        <div className={`flex items-center justify-between gap-3 ${compact ? 'mt-2.5 text-xs' : 'mt-4 text-sm'} font-semibold`}>
          <span>{isEn ? 'Construction Price Index' : 'Chỉ số giá xây dựng'}</span>
          <span className="text-[11px] font-medium text-slate-400 text-right leading-tight max-w-[140px]">
            {isEn ? 'Data structure illustration' : 'Minh họa cấu trúc dữ liệu'}
          </span>
        </div>
      </div>
    );
  }

  if (preset === 'building') {
    return (
      <div className={`relative w-full ${compact ? 'flex flex-col items-center justify-center' : ''}`}>
        {!compact && (
          <span className="absolute left-5 top-3 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-300 z-10">
            {label || 'DESIGN / ENGINEERING / TECHNOLOGY'}
          </span>
        )}
        <svg viewBox="0 0 560 390" role="img" aria-label={isEn ? 'Technical building engineering model graphic' : 'Đồ họa mô hình kỹ thuật tòa nhà'} className={`${compact ? 'h-[185px] w-auto' : 'w-full h-auto'} block`}>
          <defs>
            <pattern id="cicSvcGrid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M32 0H0V32" fill="none" stroke="#1e3352" strokeWidth="0.6" />
            </pattern>
          </defs>
          <rect width="560" height="390" fill="url(#cicSvcGrid)" />
          <g stroke="#cbd5e1" fill="none" strokeWidth="1" transform="translate(0 -15)">
            <path d="m125 120 150-75 165 50-150 75zM125 120v210l165 50 150-75V95M290 170v210" />
            <path d="M125 141 290 191 440 116M125 162 290 212 440 137M125 183 290 233 440 158M125 204 290 254 440 179M125 225 290 275 440 200M125 246 290 296 440 221M125 267 290 317 440 242M125 288 290 338 440 263M125 309 290 359 440 284M125 330 290 380 440 305" />
            <path d="M158 130v210M191 140v210M224 150v210M257 160v210M320 155v210M350 140v210M380 125v210M410 110v210" />
          </g>
          <g transform="translate(0 -15)">
            <path d="m125 120 165 50 150-75M290 170v210" stroke="#f97316" strokeWidth="3" fill="none" />
            <circle cx="125" cy="120" r="4.5" fill="#f97316" />
            <circle cx="290" cy="170" r="4.5" fill="#f97316" />
            <circle cx="440" cy="95" r="4.5" fill="#f97316" />
          </g>
        </svg>
        <div className={`${compact ? 'text-center mt-1' : 'text-right pr-2'} text-[11px] font-bold uppercase tracking-[0.1em] text-slate-300`}>
          {isEn ? 'FROM CONCEPT TO TECHNICAL DOSSIER' : 'TỪ PHƯƠNG ÁN ĐẾN HỒ SƠ KỸ THUẬT'}
        </div>
      </div>
    );
  }

  if (preset === 'green') {
    return (
      <div className={`relative grid place-items-center mx-auto ${compact ? 'w-[220px] h-[220px]' : 'w-full max-w-[420px] aspect-square'}`}>
        <div className="absolute border border-orange-500/35 rounded-full w-[95%] h-[54%] -rotate-[27deg]" />
        <div className="absolute border border-orange-500/35 rounded-full w-[88%] h-[72%] rotate-[48deg]" />
        <div
          className="relative w-[66%] aspect-square rounded-full border border-orange-500/70 flex flex-col items-center justify-center overflow-hidden shadow-[inset_-22px_-25px_45px_rgba(7,15,30,0.6),0_0_72px_rgba(234,88,12,0.22)]"
          style={{ background: 'radial-gradient(circle at 32% 25%, #274472, #122647 58%, #09152b)' }}
        >
          <span className={`${compact ? 'text-[11px]' : 'text-sm'} font-bold tracking-[0.14em] text-orange-400 uppercase`}>
            Net Zero
          </span>
          <strong className={`${compact ? 'text-4xl' : 'text-6xl'} font-black tracking-[-0.04em] leading-none text-white tabular-nums`}>
            2050
          </strong>
          {!compact && (
            <small className="text-[11px] font-bold tracking-[0.08em] text-slate-200/90 mt-2 text-center px-3">
              {isEn ? 'DATA · SOLUTIONS · TECHNOLOGY' : 'DỮ LIỆU · GIẢI PHÁP · CÔNG NGHỆ'}
            </small>
          )}
        </div>
        <span className={`absolute left-[2%] top-[20%] bg-[#102344] border border-orange-500/45 rounded-[8px] font-bold tracking-wider text-orange-300 shadow-md ${compact ? 'px-2 py-1 text-[10px]' : 'px-3 py-1.5 text-[11px]'}`}>
          GHG / ESG
        </span>
        <span className={`absolute right-[0%] top-[56%] bg-[#102344] border border-orange-500/45 rounded-[8px] font-bold tracking-wider text-orange-300 shadow-md ${compact ? 'px-2 py-1 text-[10px]' : 'px-3 py-1.5 text-[11px]'}`}>
          LCA / EPD
        </span>
        <span className={`absolute left-[8%] bottom-[6%] bg-[#102344] border border-orange-500/45 rounded-[8px] font-bold tracking-wider text-orange-300 shadow-md ${compact ? 'px-2 py-1 text-[10px]' : 'px-3 py-1.5 text-[11px]'}`}>
          ENERGY / CCUS
        </span>
      </div>
    );
  }

  if (preset === 'digital') {
    return <DigitalArtwork label={label} compact={compact} isEn={isEn} />;
  }

  if (preset === 'ai') {
    return <AiArtwork label={label} compact={compact} isEn={isEn} />;
  }

  if (preset === 'isometric_stack') {
    return (
      <IsometricStackArtwork
        headerLeft={isometricHeaderLeft}
        headerRight={isometricHeaderRight}
        slabs={isometricSlabs}
        compact={compact}
        isEn={isEn}
      />
    );
  }

  // preset === 'wind'
  return (
    <div className={`relative w-full ${compact ? 'flex flex-col items-center justify-center max-w-[360px]' : ''}`}>
      {!compact && (
        <span className="absolute left-4 top-3 text-[11px] font-bold uppercase tracking-[0.12em] text-orange-400 z-10">
          {label || 'WIND RESOURCE / EYA'}
        </span>
      )}
      <svg
        viewBox="0 0 560 360"
        role="img"
        aria-label={isEn ? 'Wind turbine and wind resource data graphic' : 'Đồ họa tuabin điện gió và dữ liệu trường gió'}
        className={`${compact ? 'h-[156px] w-auto' : 'w-full h-auto'} block`}
      >
        <g fill="none" stroke="#264069" strokeWidth="1.2">
          <path d="M0 285q180-75 560 10M0 315q250-75 560 0M0 342q280-55 560 0" />
          <path d="M0 60q100-45 230 0t330 0M0 86q120-45 230 0t330 0" strokeDasharray="4 9" />
        </g>
        {[
          { x: 160, y: 145, s: 1.08 },
          { x: 335, y: 200, s: 0.75 },
          { x: 455, y: 238, s: 0.52 },
        ].map((t, idx) => (
          <g key={idx} transform={`translate(${t.x} ${t.y}) scale(${t.s})`}>
            <path d="M-4 0-8 160H8L4 0" fill="#cbd5e1" />
            <g fill="#f8fafc" stroke="#94a3b8" strokeWidth="1">
              <path d="M0 0-6-92Q9-84 6-24L4 0Z" />
              <path d="m0 0 82 44q-15 8-60-26L0 4Z" />
              <path d="m0 0-76 52q-2-15 56-40L-2-4Z" />
              <circle r="8.5" fill="#ea580c" />
            </g>
          </g>
        ))}
      </svg>
      <div className={`${compact ? 'mt-1.5 items-center text-center' : 'px-3'} flex flex-col gap-0.5`}>
        <strong className={`${compact ? 'text-[13px]' : 'text-lg'} font-bold leading-tight text-white`}>
          {isEn ? 'Wind → Data → Energy Yield' : 'Gió → Dữ liệu → Sản lượng'}
        </strong>
        <span className={`${compact ? 'text-[10px]' : 'text-[11px]'} font-bold tracking-wider uppercase text-orange-400 leading-tight`}>
          Energy Yield Assessment
        </span>
      </div>
    </div>
  );
}
