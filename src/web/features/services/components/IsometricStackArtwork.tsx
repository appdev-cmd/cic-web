'use client';

import { useState } from 'react';
import type { IsometricSlabItem } from '@/features/services/domain/serviceLandingContract';

interface IsometricStackArtworkProps {
  headerLeft?: string;
  headerRight?: string;
  slabs?: IsometricSlabItem[];
  compact?: boolean;
  isEn?: boolean;
}

const DEFAULT_SLABS_VI: IsometricSlabItem[] = [
  {
    code: '01',
    tabLabel: 'Móng Quản trị',
    slabTitle: '01 · MÓNG QUẢN TRỊ',
    slabSubtitle: 'Quy chế · SOP · RACI · NĐ 30/2020',
    readoutTitle: 'Tầng 01 — Chuẩn hóa Quy chế, SOP & RACI trước khi mua công cụ',
    readoutDesc:
      'Định rõ ai lập, ai kiểm tra, ai phê duyệt và thể thức biểu mẫu theo Nghị định 30/2020/NĐ-CP.',
    readoutRisk:
      'Nếu bỏ qua tầng này: phần mềm cài xong không khớp thực tế, nhân sự quay lại Excel và chat cá nhân.',
  },
  {
    code: '02',
    tabLabel: 'Trục Dữ liệu',
    slabTitle: '02 · TRỤC DỮ LIỆU GỐC',
    slabSubtitle: 'Nhập 1 lần · CDE ISO 19650 · Phân quyền',
    readoutTitle: 'Tầng 02 — Thiết kế Kiến trúc dữ liệu gốc & CDE ISO 19650',
    readoutDesc:
      'Quy chuẩn dữ liệu nhập một lần, truy vết phiên bản, phân quyền đa chủ thể giữa các phòng ban và nhà thầu.',
    readoutRisk:
      'Nếu bỏ qua tầng này: hồ sơ pháp lý, bản vẽ BIM và số liệu kế toán rời rạc, mất nhiều ngày ghép báo cáo.',
  },
  {
    code: '03',
    tabLabel: 'Hệ thống & AI',
    slabTitle: '03 · HỆ THỐNG & AI',
    slabSubtitle: 'PMS-ABCD · Web–CRM/ERP · Số – Xanh',
    readoutTitle: 'Tầng 03 — Lựa chọn nền tảng, triển khai AI & chuyển đổi kép',
    readoutDesc:
      'Kết nối PMS-ABCD, Web–CRM/ERP, trợ lý AI có kiểm soát và dữ liệu năng lượng / phát thải (Số – Xanh).',
    readoutRisk:
      'Chỉ triển khai bền vững khi Tầng 01 và Tầng 02 đã chốt rõ quy trình và nguồn dữ liệu gốc.',
  },
];

const DEFAULT_SLABS_EN: IsometricSlabItem[] = [
  {
    code: '01',
    tabLabel: 'Governance Base',
    slabTitle: '01 · GOVERNANCE BASE',
    slabSubtitle: 'Charters · SOP · RACI · Decree 30',
    readoutTitle: 'Layer 01 — Standardize Governance, SOP & RACI before buying tools',
    readoutDesc:
      'Define who drafts, reviews, approves, and standardizes official templates under Vietnam regulations.',
    readoutRisk:
      'Skipping this layer causes software to mismatch daily operations, pushing teams back to Excel and chat.',
  },
  {
    code: '02',
    tabLabel: 'Master Data',
    slabTitle: '02 · MASTER DATA AXIS',
    slabSubtitle: 'Enter once · CDE ISO 19650 · Access',
    readoutTitle: 'Layer 02 — Master Data Architecture & ISO 19650 CDE',
    readoutDesc:
      'Single-entry data rules, version control, and role-based permissions across departments and contractors.',
    readoutRisk:
      'Skipping this layer leaves legal records, BIM models, and accounting isolated, delaying reporting for days.',
  },
  {
    code: '03',
    tabLabel: 'Systems & AI',
    slabTitle: '03 · SYSTEMS & AI',
    slabSubtitle: 'PMS-ABCD · Web–CRM/ERP · Twin Transition',
    readoutTitle: 'Layer 03 — Platform Selection, AI Workflows & Dual Transition',
    readoutDesc:
      'Connect PMS-ABCD, Web–CRM/ERP, governed AI assistants, and energy / emissions datasets.',
    readoutRisk:
      'Sustainable only after Layers 01 and 02 establish clear workflows and verified source data.',
  },
];

const SLAB_GEOMETRY = [
  {
    top: '270,178 438,222 270,266 102,222',
    left: '102,222 270,266 270,278 102,234',
    right: '438,222 270,266 270,278 438,234',
    cross1: [186, 200, 354, 244],
    cross2: [354, 200, 186, 244],
    titleY: 221,
    subY: 237,
    coord: 'Z+0',
    coordY: 226,
  },
  {
    top: '270,96 438,140 270,184 102,140',
    left: '102,140 270,184 270,196 102,152',
    right: '438,140 270,184 270,196 438,152',
    cross1: [186, 118, 354, 162],
    cross2: [354, 118, 186, 162],
    titleY: 139,
    subY: 155,
    coord: 'Z+1',
    coordY: 144,
  },
  {
    top: '270,14 438,58 270,102 102,58',
    left: '102,58 270,102 270,114 102,70',
    right: '438,58 270,102 270,114 438,70',
    cross1: [186, 36, 354, 80],
    cross2: [354, 36, 186, 80],
    titleY: 57,
    subY: 73,
    coord: 'Z+2',
    coordY: 62,
  },
] as const;

export function IsometricStackArtwork({
  headerLeft,
  headerRight,
  slabs,
  compact = false,
  isEn = false,
}: IsometricStackArtworkProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const items =
    slabs && slabs.length > 0 ? slabs.slice(0, 3) : isEn ? DEFAULT_SLABS_EN : DEFAULT_SLABS_VI;

  if (compact) {
    return (
      <div className="relative w-full flex flex-col items-center justify-center">
        <svg
          viewBox="0 0 540 292"
          role="img"
          aria-label={isEn ? '3-layer enterprise transformation architecture' : 'Sơ đồ kiến trúc 3 tầng chuyển đổi số'}
          className="h-[190px] w-auto block"
        >
          <line x1="270" y1="8" x2="270" y2="282" stroke="#475569" strokeWidth="1" strokeDasharray="3 5" />
          {SLAB_GEOMETRY.map((geo, idx) => {
            const isTop = idx === 2;
            return (
              <g key={geo.coord}>
                <polygon points={geo.left} fill={isTop ? 'rgba(194,65,12,0.38)' : '#13294b'} stroke={isTop ? '#f97316' : '#64748b'} strokeWidth="1.2" />
                <polygon points={geo.right} fill={isTop ? 'rgba(154,52,18,0.42)' : '#0f203b'} stroke={isTop ? '#f97316' : '#64748b'} strokeWidth="1.2" />
                <polygon points={geo.top} fill={isTop ? 'rgba(234,88,12,0.24)' : '#122748'} stroke={isTop ? '#f97316' : '#64748b'} strokeWidth={isTop ? '2' : '1.4'} />
              </g>
            );
          })}
        </svg>
      </div>
    );
  }

  return (
    <div
      className="relative bg-[#0e2142] border border-slate-400/25 rounded-[3px] min-w-0 max-w-full"
      aria-label={
        isEn
          ? 'Interactive 3-layer digital transformation architecture model'
          : 'Mô hình tương tác kiến trúc 3 tầng chuyển đổi số CIC'
      }
    >
      <span aria-hidden="true" className="pointer-events-none select-none absolute -top-1.5 -left-1.5 w-[11px] h-[11px] text-[12px] leading-[11px] text-center font-light text-slate-400/55">+</span>
      <span aria-hidden="true" className="pointer-events-none select-none absolute -top-1.5 -right-1.5 w-[11px] h-[11px] text-[12px] leading-[11px] text-center font-light text-slate-400/55">+</span>
      <span aria-hidden="true" className="pointer-events-none select-none absolute -bottom-1.5 -left-1.5 w-[11px] h-[11px] text-[12px] leading-[11px] text-center font-light text-slate-400/55">+</span>
      <span aria-hidden="true" className="pointer-events-none select-none absolute -bottom-1.5 -right-1.5 w-[11px] h-[11px] text-[12px] leading-[11px] text-center font-light text-slate-400/55">+</span>

      <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-slate-400/20 text-[11px] uppercase tracking-[0.08em] text-slate-300 tabular-nums">
        <span>{headerLeft || (isEn ? 'Architecture Section · 03 Layers' : 'Mặt cắt kiến trúc · 03 tầng')}</span>
        <strong className="text-orange-400 font-bold shrink-0">
          {headerRight || (isEn ? 'Select a layer' : 'Bấm chọn từng tầng')}
        </strong>
      </div>

      <div className="px-3 pt-2">
        <svg
          viewBox="0 0 540 292"
          role="img"
          aria-label={
            isEn
              ? 'Isometric 3-layer enterprise digital transformation blueprint'
              : 'Sơ đồ mặt cắt đẳng cự 3 tầng chuyển đổi số doanh nghiệp'
          }
          className="w-full h-auto block overflow-visible"
        >
          <line x1="270" y1="8" x2="270" y2="282" stroke="#475569" strokeWidth="1" strokeDasharray="3 5" />
          <line x1="56" y1="140" x2="86" y2="140" stroke="#334155" strokeWidth="1" />
          <line x1="454" y1="140" x2="484" y2="140" stroke="#334155" strokeWidth="1" />

          {items.map((slab, idx) => {
            const geo = SLAB_GEOMETRY[idx] ?? SLAB_GEOMETRY[0];
            const active = idx === activeIdx;
            return (
              <g
                key={slab.code || idx}
                role="button"
                tabIndex={0}
                aria-label={slab.slabTitle}
                onClick={() => setActiveIdx(idx)}
                onMouseEnter={() => setActiveIdx(idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveIdx(idx);
                  }
                }}
                className="cursor-pointer outline-none"
                style={{
                  transform: active ? 'translateY(-7px)' : 'translateY(0px)',
                  transition: 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                <polygon
                  points={geo.left}
                  fill={active ? 'rgba(194, 65, 12, 0.36)' : '#13294b'}
                  stroke={active ? '#f97316' : '#64748b'}
                  strokeWidth="1.2"
                  className="transition-colors duration-200"
                />
                <polygon
                  points={geo.right}
                  fill={active ? 'rgba(154, 52, 18, 0.42)' : '#0f203b'}
                  stroke={active ? '#f97316' : '#64748b'}
                  strokeWidth="1.2"
                  className="transition-colors duration-200"
                />
                <polygon
                  points={geo.top}
                  fill={active ? 'rgba(234, 88, 12, 0.24)' : '#122748'}
                  stroke={active ? '#f97316' : '#64748b'}
                  strokeWidth={active ? '2' : '1.4'}
                  className="transition-colors duration-200"
                />
                <line x1={geo.cross1[0]} y1={geo.cross1[1]} x2={geo.cross1[2]} y2={geo.cross1[3]} stroke="rgba(255,255,255,0.12)" strokeWidth="0.9" />
                <line x1={geo.cross2[0]} y1={geo.cross2[1]} x2={geo.cross2[2]} y2={geo.cross2[3]} stroke="rgba(255,255,255,0.12)" strokeWidth="0.9" />
                <text
                  x="270"
                  y={geo.titleY}
                  textAnchor="middle"
                  fill={active ? '#ffedd5' : '#cbd5e1'}
                  fontSize="11.5"
                  fontWeight="700"
                  className="tracking-[0.04em]"
                  style={{ paintOrder: 'stroke', stroke: active ? '#4a1d06' : '#122748', strokeWidth: '4px', strokeLinejoin: 'round' }}
                >
                  {slab.slabTitle}
                </text>
                {slab.slabSubtitle && (
                  <text
                    x="270"
                    y={geo.subY}
                    textAnchor="middle"
                    fill={active ? '#fed7aa' : '#94a3b8'}
                    fontSize="9.5"
                    style={{ paintOrder: 'stroke', stroke: active ? '#4a1d06' : '#122748', strokeWidth: '3px', strokeLinejoin: 'round' }}
                  >
                    {slab.slabSubtitle}
                  </text>
                )}
              </g>
            );
          })}

          {SLAB_GEOMETRY.slice(0, items.length).map((geo) => (
            <text
              key={`z-${geo.coord}`}
              x="28"
              y={geo.coordY}
              fill="#64748b"
              fontSize="9"
            >
              {geo.coord}
            </text>
          ))}
        </svg>
      </div>

      <div
        role="tablist"
        aria-label={isEn ? 'Select architecture layer' : 'Chọn tầng kiến trúc'}
        className="grid grid-cols-3 border-y border-slate-400/20"
      >
        {items.map((slab, idx) => {
          const active = idx === activeIdx;
          return (
            <button
              key={`btn-${slab.code || idx}`}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveIdx(idx)}
              className={`border-r last:border-r-0 border-slate-400/20 px-2.5 py-2.5 text-left text-xs font-bold cursor-pointer transition-colors ${
                active
                  ? 'bg-orange-600/15 text-white shadow-[inset_0_2px_0_#f97316]'
                  : 'bg-transparent text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <span className="block text-[10px] text-orange-400 tracking-[0.08em] mb-0.5 tabular-nums">
                [{slab.code || String(idx + 1).padStart(2, '0')}]
              </span>
              <span className="block leading-tight">{slab.tabLabel}</span>
            </button>
          );
        })}
      </div>

      <div className="grid px-4 py-3.5">
        {items.map((slab, idx) => {
          const active = idx === activeIdx;
          return (
            <div
              key={`readout-${slab.code || idx}`}
              aria-hidden={!active}
              className={`col-start-1 row-start-1 space-y-1.5 transition-opacity duration-200 ${
                active
                  ? 'opacity-100 visible'
                  : 'opacity-0 invisible pointer-events-none select-none'
              }`}
            >
              <div className="text-[13.5px] font-bold text-white leading-snug">
                {slab.readoutTitle}
              </div>
              <div className="text-[12.5px] text-slate-300 leading-relaxed">
                {slab.readoutDesc}
              </div>
              {slab.readoutRisk && (
                <div className="text-[12px] text-orange-300 leading-snug pt-1.5 border-t border-dashed border-slate-400/25">
                  {slab.readoutRisk}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
