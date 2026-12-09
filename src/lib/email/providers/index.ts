import 'server-only';
import type { ResolvedMailRuntimeConfig } from '@/features/system-settings/server/integrationsResolver';
import type { IEmailProvider } from '../types';
import { SmtpEmailProvider } from './smtp';
import { SimulatedEmailProvider } from './simulated';

/**
 * Resolves the active mail transport provider from runtime CMS/ENV configuration.
 * Level 2 (Resend API + webhook tracking) slots directly in here without changing
 * any caller, logging schema, or retry flow:
 *   if (cfg.provider === 'resend') return new ResendEmailProvider(cfg);
 */
export function resolveEmailProvider(cfg: ResolvedMailRuntimeConfig): IEmailProvider {
  if (cfg.isConfigured) {
    return new SmtpEmailProvider(cfg);
  }
  return new SimulatedEmailProvider();
}
