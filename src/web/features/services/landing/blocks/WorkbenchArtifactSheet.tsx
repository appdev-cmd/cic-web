'use client';

import type {
  RaciRoleCode,
  WorkbenchSheet,
} from '@/features/services/domain/serviceLandingContract';

interface WorkbenchArtifactSheetProps {
  sheet: WorkbenchSheet;
}

const RACI_BADGE_CLASSES: Record<RaciRoleCode, string> = {
  R: 'bg-orange-600 text-white',
  A: 'bg-orange-50 text-orange-700 border border-orange-300',
  C: 'bg-slate-100 text-slate-700 border border-slate-300',
  I: 'text-slate-400',
};

const RULER_TONE_CLASSES: Record<'hot' | 'mid' | 'muted', string> = {
  hot: 'bg-orange-600',
  mid: 'bg-slate-700',
  muted: 'bg-slate-400',
};

export function WorkbenchArtifactSheet({ sheet }: WorkbenchArtifactSheetProps) {
  return (
    <div className="min-w-0 max-w-full bg-white border border-slate-300 rounded-[3px]">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-100 border-b border-slate-300 font-mono text-[11px] font-bold uppercase tracking-[0.07em] text-slate-700 tabular-nums">
        <span>{sheet.sheetTitle}</span>
        {sheet.sheetMeta && <span className="text-orange-700">{sheet.sheetMeta}</span>}
      </div>

      {sheet.kind === 'ruler' && (
        <>
          <div className="p-5">
            {sheet.scaleLabels.length > 0 && (
              <div className="flex justify-between font-mono text-[10.5px] text-slate-400 pb-1.5 mb-3 border-b border-slate-200 tabular-nums">
                {sheet.scaleLabels.map((lbl, idx) => (
                  <span key={idx}>{lbl}</span>
                ))}
              </div>
            )}
            <div className="space-y-3.5">
              {sheet.bars.map((bar, idx) => (
                <div key={idx}>
                  <div className="flex items-baseline justify-between gap-2 text-[12.5px] font-bold text-slate-800 mb-1.5">
                    <span>{bar.label}</span>
                    <span className="text-orange-700 tabular-nums shrink-0">{bar.valueText}</span>
                  </div>
                  <div
                    className="relative h-2.5 bg-slate-100 border border-slate-200"
                    style={{
                      backgroundImage:
                        'linear-gradient(90deg, rgba(148, 163, 184, 0.35) 1px, transparent 1px)',
                      backgroundSize: '25% 100%',
                    }}
                  >
                    <div
                      className={`relative h-full ${RULER_TONE_CLASSES[bar.tone]}`}
                      style={{ width: `${Math.min(100, Math.max(0, bar.percent))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {sheet.footerCells && sheet.footerCells.length > 0 && (
            <div
              className={`grid border-t border-slate-200 ${
                sheet.footerCells.length === 4
                  ? 'grid-cols-2 sm:grid-cols-4'
                  : 'grid-cols-1 sm:grid-cols-3'
              }`}
            >
              {sheet.footerCells.map((cell, idx) => (
                <div
                  key={idx}
                  className={`px-3 py-2.5 border-b sm:border-b-0 sm:border-r last:border-r-0 border-slate-200 ${
                    cell.highlight ? 'bg-orange-50' : 'bg-slate-50'
                  }`}
                >
                  <strong
                    className={`block text-[10.5px] uppercase tracking-[0.06em] mb-0.5 ${
                      cell.highlight ? 'text-orange-700' : 'text-slate-900'
                    }`}
                  >
                    {cell.label}
                  </strong>
                  <span className="block text-[11.5px] text-slate-600 leading-snug">
                    {cell.text}
                  </span>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {sheet.kind === 'raci' && (
        <>
          <div className="overflow-x-auto max-w-full">
            <table className="w-full min-w-[480px] border-collapse text-[12.5px]">
              <thead>
                <tr>
                  {sheet.columns.map((col, idx) => (
                    <th
                      key={idx}
                      className={`py-2.5 px-2 text-[10.5px] font-bold uppercase tracking-[0.05em] text-slate-600 border-b border-slate-300 border-r last:border-r-0 border-slate-200 bg-slate-50 ${
                        idx === 0 ? 'text-left pl-3' : 'text-center'
                      }`}
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sheet.rows.map((row, rIdx) => (
                  <tr key={rIdx} className="border-b last:border-b-0 border-slate-200">
                    <td className="py-2.5 pl-3 pr-2 text-left font-semibold text-slate-800 border-r border-slate-100">
                      {row.step}
                    </td>
                    {row.roles.map((role, cIdx) => (
                      <td
                        key={cIdx}
                        className="py-2.5 px-2 text-center border-r border-slate-100"
                      >
                        <span
                          className={`inline-block min-w-[24px] px-1.5 py-0.5 rounded-[2px] text-[11px] font-extrabold ${RACI_BADGE_CLASSES[role]}`}
                        >
                          {role}
                        </span>
                      </td>
                    ))}
                    <td className="py-2.5 px-2 text-center font-mono text-[11.5px] text-slate-600 whitespace-nowrap tabular-nums">
                      {row.sla}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {sheet.legend && sheet.legend.length > 0 && (
            <div className="px-3.5 py-2.5 border-t border-slate-200 bg-slate-50 text-[11.5px] text-slate-600 flex flex-wrap gap-3.5">
              {sheet.legend.map((entry, idx) => (
                <span key={idx}>
                  <strong className="text-slate-900">{entry.code}</strong> {entry.label}
                </span>
              ))}
            </div>
          )}
        </>
      )}

      {sheet.kind === 'data_bus' && (
        <div className="p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {sheet.topNodes.map((node, idx) => (
              <div
                key={idx}
                className="border border-slate-300 bg-slate-50 px-3.5 py-3 text-[12.5px] font-bold text-slate-800 rounded-[2px]"
              >
                {node.title}
                {node.subtitle && (
                  <small className="block text-[11px] font-normal text-slate-500 mt-0.5">
                    {node.subtitle}
                  </small>
                )}
              </div>
            ))}
          </div>

          <div aria-hidden="true" className="grid grid-cols-2 h-[22px]">
            <div className="border-l border-slate-400 ml-[50%]" />
            <div className="border-l border-slate-400 ml-[50%]" />
          </div>

          <div className="border-2 border-orange-600 bg-orange-50 px-4 py-4 text-center rounded-[2px]">
            <strong className="block text-[13px] tracking-[0.06em] text-orange-700 uppercase">
              {sheet.coreTitle}
            </strong>
            {sheet.coreSubtitle && (
              <span className="block text-[12px] text-slate-700 mt-1">{sheet.coreSubtitle}</span>
            )}
          </div>

          <div aria-hidden="true" className="grid grid-cols-2 h-[22px]">
            <div className="border-l border-slate-400 ml-[50%]" />
            <div className="border-l border-slate-400 ml-[50%]" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {sheet.bottomNodes.map((node, idx) => (
              <div
                key={idx}
                className="border border-slate-300 bg-slate-50 px-3.5 py-3 text-[12.5px] font-bold text-slate-800 rounded-[2px]"
              >
                {node.title}
                {node.subtitle && (
                  <small className="block text-[11px] font-normal text-slate-500 mt-0.5">
                    {node.subtitle}
                  </small>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {sheet.kind === 'pipeline' && (
        <div className="p-5 divide-y divide-slate-200">
          {sheet.stages.map((stage, idx) => (
            <div
              key={idx}
              className="grid grid-cols-[74px_1fr] gap-3.5 py-3.5 first:pt-0 last:pb-0 items-start"
            >
              <span className="font-mono text-[11px] font-bold text-orange-700 bg-orange-50 border border-orange-200 px-1.5 py-1 text-center rounded-[2px] tabular-nums">
                {stage.tag}
              </span>
              <div className="min-w-0">
                <strong className="block text-[13.5px] text-slate-900 mb-0.5">
                  {stage.title}
                </strong>
                <p className="text-[12.5px] text-slate-600 leading-[1.48]">{stage.description}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {sheet.kind === 'dual_ledger' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 border-t border-slate-200">
          <div className="p-4 sm:p-[18px] border-b sm:border-b-0 sm:border-r border-slate-200">
            <div className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-orange-700 mb-3">
              {sheet.leftHeading}
            </div>
            <div className="divide-y divide-dashed divide-slate-200">
              {sheet.leftItems.map((item, idx) => (
                <div
                  key={idx}
                  className="py-2.5 first:pt-0 last:pb-0 text-[12.5px] leading-[1.45] text-slate-700"
                >
                  <strong className="block text-slate-900 mb-0.5">{item.title}</strong>
                  <span>{item.text}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="p-4 sm:p-[18px]">
            <div className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-slate-700 mb-3">
              {sheet.rightHeading}
            </div>
            <div className="divide-y divide-dashed divide-slate-200">
              {sheet.rightItems.map((item, idx) => (
                <div
                  key={idx}
                  className="py-2.5 first:pt-0 last:pb-0 text-[12.5px] leading-[1.45] text-slate-700"
                >
                  <strong className="block text-slate-900 mb-0.5">{item.title}</strong>
                  <span>{item.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
