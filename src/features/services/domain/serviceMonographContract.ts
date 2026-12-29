import { z } from 'zod';

/**
 * CIC Services Engineering Monograph Block Schemas — Single Source of Truth
 * Pure TypeScript + Zod schemas for photo-free consulting & blueprint service pages.
 */

const shortStr = (max = 300) => z.string().trim().max(max);
const optStr = (max = 300) => z.string().trim().max(max).optional().default('');

export const isometricSlabItemSchema = z.object({
  code: shortStr(20),
  tabLabel: shortStr(60),
  slabTitle: shortStr(80),
  slabSubtitle: optStr(120),
  readoutTitle: shortStr(180),
  readoutDesc: shortStr(320),
  readoutRisk: optStr(320),
});
export type IsometricSlabItem = z.infer<typeof isometricSlabItemSchema>;

export const sequenceCompareSchema = z.object({
  badLabel: optStr(80),
  badSteps: z.array(shortStr(100)).max(6).default([]),
  goodLabel: optStr(80),
  goodSteps: z.array(shortStr(100)).max(6).default([]),
});
export type SequenceCompare = z.infer<typeof sequenceCompareSchema>;

export const diagnosticLedgerItemSchema = z.object({
  title: shortStr(180),
  leadLabel: optStr(60),
  description: shortStr(600),
});
export type DiagnosticLedgerItem = z.infer<typeof diagnosticLedgerItemSchema>;

export const workbenchDeliverableSchema = z.object({
  code: shortStr(24),
  text: shortStr(240),
  href: optStr(400),
});
export type WorkbenchDeliverable = z.infer<typeof workbenchDeliverableSchema>;

export const workbenchRulerSheetSchema = z.object({
  kind: z.literal('ruler'),
  sheetTitle: shortStr(120),
  sheetMeta: optStr(80),
  scaleLabels: z.array(shortStr(20)).max(8).default([]),
  bars: z
    .array(
      z.object({
        label: shortStr(140),
        valueText: shortStr(40),
        percent: z.number().min(0).max(100),
        tone: z.enum(['hot', 'mid', 'muted']).default('muted'),
      }),
    )
    .max(8)
    .default([]),
  footerCells: z
    .array(
      z.object({
        label: shortStr(60),
        text: shortStr(140),
        highlight: z.boolean().optional().default(false),
      }),
    )
    .max(6)
    .optional()
    .default([]),
});
export type WorkbenchRulerSheet = z.infer<typeof workbenchRulerSheetSchema>;

export const RACI_ROLE_CODES = ['R', 'A', 'C', 'I'] as const;
export type RaciRoleCode = (typeof RACI_ROLE_CODES)[number];

export const workbenchRaciSheetSchema = z.object({
  kind: z.literal('raci'),
  sheetTitle: shortStr(120),
  sheetMeta: optStr(80),
  columns: z.array(shortStr(60)).max(8).default([]),
  rows: z
    .array(
      z.object({
        step: shortStr(140),
        roles: z.array(z.enum(RACI_ROLE_CODES)).max(6),
        sla: shortStr(40),
      }),
    )
    .max(10)
    .default([]),
  legend: z
    .array(
      z.object({
        code: shortStr(8),
        label: shortStr(60),
      }),
    )
    .max(6)
    .optional()
    .default([]),
});
export type WorkbenchRaciSheet = z.infer<typeof workbenchRaciSheetSchema>;

export const workbenchBusNodeSchema = z.object({
  title: shortStr(80),
  subtitle: optStr(120),
});

export const workbenchDataBusSheetSchema = z.object({
  kind: z.literal('data_bus'),
  sheetTitle: shortStr(120),
  sheetMeta: optStr(80),
  topNodes: z.array(workbenchBusNodeSchema).max(2).default([]),
  coreTitle: shortStr(120),
  coreSubtitle: optStr(200),
  bottomNodes: z.array(workbenchBusNodeSchema).max(2).default([]),
});
export type WorkbenchDataBusSheet = z.infer<typeof workbenchDataBusSheetSchema>;

export const workbenchPipelineSheetSchema = z.object({
  kind: z.literal('pipeline'),
  sheetTitle: shortStr(120),
  sheetMeta: optStr(80),
  stages: z
    .array(
      z.object({
        tag: shortStr(30),
        title: shortStr(140),
        description: shortStr(320),
      }),
    )
    .max(6)
    .default([]),
});
export type WorkbenchPipelineSheet = z.infer<typeof workbenchPipelineSheetSchema>;

export const workbenchDualItemSchema = z.object({
  title: shortStr(100),
  text: shortStr(240),
});

export const workbenchDualLedgerSheetSchema = z.object({
  kind: z.literal('dual_ledger'),
  sheetTitle: shortStr(120),
  sheetMeta: optStr(80),
  leftHeading: shortStr(100),
  leftItems: z.array(workbenchDualItemSchema).max(6).default([]),
  rightHeading: shortStr(100),
  rightItems: z.array(workbenchDualItemSchema).max(6).default([]),
});
export type WorkbenchDualLedgerSheet = z.infer<typeof workbenchDualLedgerSheetSchema>;

export const workbenchSheetSchema = z.discriminatedUnion('kind', [
  workbenchRulerSheetSchema,
  workbenchRaciSheetSchema,
  workbenchDataBusSheetSchema,
  workbenchPipelineSheetSchema,
  workbenchDualLedgerSheetSchema,
]);
export type WorkbenchSheet = z.infer<typeof workbenchSheetSchema>;

export const SECTOR_CAD_MARKS = ['investor', 'factory', 'bim_cube', 'network'] as const;
export const sectorCadMarkSchema = z.enum(SECTOR_CAD_MARKS);
export type SectorCadMark = z.infer<typeof sectorCadMarkSchema>;

export const monumentalProofItemSchema = z.object({
  valueMain: shortStr(30),
  valueSuffix: optStr(20),
  description: shortStr(400),
});
export type MonumentalProofItem = z.infer<typeof monumentalProofItemSchema>;

export const ecosystemSpecRowSchema = z.object({
  title: shortStr(140),
  subtitle: optStr(200),
  highlight: z.boolean().optional().default(false),
  items: z.array(shortStr(80)).max(20).default([]),
});
export type EcosystemSpecRow = z.infer<typeof ecosystemSpecRowSchema>;
