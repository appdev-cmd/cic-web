import 'server-only';
import dns from 'node:dns/promises';
import { AppError } from '@/server/errors';
import { isPublicSmtpIp, validateSmtpHostFormat } from '@/shared/security/smtpHostValidation';

export type SmtpDnsLookupResult = readonly { address: string; family: number }[];
export type SmtpDnsLookupFn = (host: string) => Promise<SmtpDnsLookupResult>;

const DEFAULT_DNS_TIMEOUT_MS = 4000;

async function defaultLookup(host: string): Promise<SmtpDnsLookupResult> {
  const timeout = new Promise<never>((_, reject) => {
    setTimeout(() => reject(new Error('DNS_TIMEOUT')), DEFAULT_DNS_TIMEOUT_MS);
  });
  return Promise.race([
    dns.lookup(host, { all: true, verbatim: true }),
    timeout,
  ]);
}

/**
 * Validates SMTP host format and checks resolved DNS records to prevent
 * SSRF via DNS rebinding / wildcard DNS services (e.g. nip.io, localtest.me).
 */
export async function assertSafeSmtpHost(
  rawHost: string,
  options: { requireDnsResolution?: boolean; lookupFn?: SmtpDnsLookupFn } = {}
): Promise<string> {
  const formatResult = validateSmtpHostFormat(rawHost);
  if ('reason' in formatResult) {
    throw new AppError(formatResult.reason, 'VALIDATION_ERROR');
  }
  const normalized = formatResult.normalizedHost;
  if (!normalized) return '';

  // Literal IP addresses already passed isPublicIpv4/isPublicIpv6 in validateSmtpHostFormat
  if (/^\d+\.\d+\.\d+\.\d+$/.test(normalized) || normalized.includes(':')) {
    return normalized;
  }

  const lookup = options.lookupFn ?? defaultLookup;
  let records: SmtpDnsLookupResult;
  try {
    records = await lookup(normalized);
  } catch {
    if (options.requireDnsResolution) {
      throw new AppError(`Không thể phân giải tên miền SMTP "${normalized}".`, 'VALIDATION_ERROR');
    }
    return normalized;
  }

  if (records.length === 0) {
    if (options.requireDnsResolution) {
      throw new AppError(`Tên miền SMTP "${normalized}" không có bản ghi IP hợp lệ.`, 'VALIDATION_ERROR');
    }
    return normalized;
  }

  for (const record of records) {
    if (!isPublicSmtpIp(record.address)) {
      throw new AppError(
        `SMTP Host "${normalized}" phân giải về IP nội bộ/loopback (${record.address}) nên bị chặn vì lý do bảo mật.`,
        'VALIDATION_ERROR'
      );
    }
  }

  return normalized;
}
