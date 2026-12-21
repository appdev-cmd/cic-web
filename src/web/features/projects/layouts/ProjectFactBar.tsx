'use client';

import React from 'react';
import type { ProjectFactItem } from '@/features/projects/domain/projectLayoutContract';

interface ProjectFactBarProps {
  facts: readonly ProjectFactItem[];
}

export function ProjectFactBar({ facts }: ProjectFactBarProps) {
  const validFacts = facts.filter((item) => item.label.trim() || item.value.trim());
  if (validFacts.length === 0) return null;

  const gridColsClass =
    validFacts.length >= 4
      ? 'grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 sm:divide-x'
      : validFacts.length === 3
        ? 'grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x'
        : validFacts.length === 2
          ? 'grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x'
          : 'grid-cols-1';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-7 relative z-10">
      <div
        className={`grid ${gridColsClass} bg-white border border-slate-200 rounded-xl shadow-md divide-slate-200 overflow-hidden`}
      >
        {validFacts.map((fact, idx) => (
          <div key={`${fact.label}-${idx}`} className="p-5 sm:px-7">
            <span className="block text-xs text-slate-500 font-medium mb-1">{fact.label}</span>
            <strong
              className={`block text-xl sm:text-2xl font-extrabold leading-snug ${
                fact.highlight ? 'text-orange-600' : 'text-slate-950'
              }`}
            >
              {fact.value}
            </strong>
          </div>
        ))}
      </div>
    </div>
  );
}
