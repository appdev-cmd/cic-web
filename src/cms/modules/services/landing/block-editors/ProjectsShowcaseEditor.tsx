'use client';

import React from 'react';
import { Image as ImageIcon, Plus, Trash2 } from 'lucide-react';
import { type ProjectsShowcaseBlock } from '@/features/services/domain/serviceLandingContract';
import { createBlockId } from '@/features/services/domain/serviceLandingDefaults';
import { ImageLinkFieldInput } from '@/shared/components/media/ImageLinkFieldInput';

interface Props {
  block: ProjectsShowcaseBlock;
  onChange: (next: ProjectsShowcaseBlock) => void;
  onPickImage: (currentUrl: string, apply: (url: string) => void) => void;
}

const inputCls =
  'w-full px-3 py-2 text-sm rounded-[8px] border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500';
const labelCls = 'block text-xs font-semibold text-slate-700 mb-1';

export function ProjectsShowcaseEditor({ block, onChange, onPickImage }: Props) {
  const groups = block.groups ?? [];

  const updateGroup = (idx: number, patch: Partial<ProjectsShowcaseBlock['groups'][number]>) => {
    onChange({ ...block, groups: groups.map((g, i) => (i === idx ? { ...g, ...patch } : g)) });
  };

  return (
    <div className="space-y-4">
      <div>
        <label className={labelCls}>Mô tả mở đầu</label>
        <textarea
          rows={2}
          value={block.description}
          onChange={(e) => onChange({ ...block, description: e.target.value })}
          className={inputCls}
        />
      </div>

      {groups.map((grp, gIdx) => (
        <div key={grp.id} className="p-4 rounded-[10px] border border-slate-200 bg-slate-50 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-orange-700">Nhóm dự án #{gIdx + 1}</span>
            <button
              type="button"
              onClick={() => onChange({ ...block, groups: groups.filter((_, i) => i !== gIdx) })}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-[8px] border border-red-200 bg-white text-red-600 text-xs font-semibold hover:bg-red-50 cursor-pointer"
            >
              <Trash2 size={12} /> Xóa nhóm
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_160px] gap-2">
            <input
              type="text"
              placeholder="Tên nhóm dự án"
              value={grp.title}
              onChange={(e) => updateGroup(gIdx, { title: e.target.value })}
              className={inputCls}
            />
            <input
              type="text"
              placeholder="Nhãn badge"
              value={grp.badge}
              onChange={(e) => updateGroup(gIdx, { badge: e.target.value })}
              className={inputCls}
            />
          </div>

          <div className="space-y-2">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Dự án tiêu biểu (có ảnh)
            </span>
            {(grp.featured ?? []).map((proj, pIdx) => (
              <div key={pIdx} className="p-3 rounded-[8px] bg-white border border-slate-200 space-y-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Tên dự án"
                    value={proj.title}
                    onChange={(e) =>
                      updateGroup(gIdx, {
                        featured: grp.featured!.map((p, i) =>
                          i === pIdx ? { ...p, title: e.target.value } : p,
                        ),
                      })
                    }
                    className={inputCls}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onPickImage(proj.image || '', (url) =>
                        updateGroup(gIdx, {
                          featured: grp.featured!.map((p, i) =>
                            i === pIdx ? { ...p, image: url } : p,
                          ),
                        }),
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-[8px] border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer shrink-0"
                  >
                    <ImageIcon size={13} /> Ảnh
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateGroup(gIdx, {
                        featured: grp.featured!.filter((_, i) => i !== pIdx),
                      })
                    }
                    className="p-2 rounded-[8px] border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
                <input
                  type="text"
                  placeholder="Mô tả ngắn"
                  value={proj.description}
                  onChange={(e) =>
                    updateGroup(gIdx, {
                      featured: grp.featured!.map((p, i) =>
                        i === pIdx ? { ...p, description: e.target.value } : p,
                      ),
                    })
                  }
                  className={inputCls}
                />
                <ImageLinkFieldInput
                  value={proj.href || ''}
                  onChange={(href) =>
                    updateGroup(gIdx, {
                      featured: grp.featured!.map((p, i) =>
                        i === pIdx ? { ...p, href } : p,
                      ),
                    })
                  }
                  inputClassName={`${inputCls} font-mono text-xs`}
                  labelClassName={labelCls}
                />
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                updateGroup(gIdx, {
                  featured: [
                    ...(grp.featured ?? []),
                    { title: '', description: '', image: '', imageCaption: '', href: '' },
                  ],
                })
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] border border-orange-200 bg-orange-50 text-orange-700 text-xs font-semibold hover:bg-orange-100 cursor-pointer"
            >
              <Plus size={12} /> Thêm dự án nổi bật
            </button>
          </div>

          <div className="space-y-2">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Danh sách dự án rút gọn
            </span>
            {(grp.records ?? []).map((rec, rIdx) => (
              <div key={rIdx} className="grid grid-cols-[1fr_1.4fr_auto] gap-2">
                <input
                  type="text"
                  placeholder="Tên dự án"
                  value={rec.title}
                  onChange={(e) =>
                    updateGroup(gIdx, {
                      records: grp.records!.map((r, i) =>
                        i === rIdx ? { ...r, title: e.target.value } : r,
                      ),
                    })
                  }
                  className={inputCls}
                />
                <input
                  type="text"
                  placeholder="Mô tả"
                  value={rec.description}
                  onChange={(e) =>
                    updateGroup(gIdx, {
                      records: grp.records!.map((r, i) =>
                        i === rIdx ? { ...r, description: e.target.value } : r,
                      ),
                    })
                  }
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() =>
                    updateGroup(gIdx, { records: grp.records!.filter((_, i) => i !== rIdx) })
                  }
                  className="p-2 rounded-[8px] border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                updateGroup(gIdx, {
                  records: [...(grp.records ?? []), { title: '', description: '', href: '' }],
                })
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] border border-orange-200 bg-orange-50 text-orange-700 text-xs font-semibold hover:bg-orange-100 cursor-pointer"
            >
              <Plus size={12} /> Thêm dòng dự án
            </button>
          </div>
        </div>
      ))}

      <button
        type="button"
        onClick={() =>
          onChange({
            ...block,
            groups: [
              ...groups,
              {
                id: createBlockId('grp'),
                title: `Nhóm dự án ${groups.length + 1}`,
                badge: 'Tiêu biểu',
                featured: [],
                records: [],
              },
            ],
          })
        }
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-orange-200 bg-orange-50 text-orange-700 text-xs font-semibold hover:bg-orange-100 cursor-pointer"
      >
        <Plus size={14} /> Thêm nhóm dự án
      </button>
    </div>
  );
}
