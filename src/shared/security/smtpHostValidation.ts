const BLOCKED_SMTP_HOST_NAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata',
  'metadata.google.internal',
  'metadata.goog',
  'metadata.azure.internal',
  'instance-data',
]);

const HOSTNAME_LABEL_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;

function parseIpv4Octets(ip: string): [number, number, number, number] | null {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;
  const nums: number[] = [];
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    if (part.length > 1 && part.startsWith('0')) return null; // Reject octal-like leading zeros
    const n = Number(part);
    if (!Number.isInteger(n) || n < 0 || n > 255) return null;
    nums.push(n);
  }
  return nums as [number, number, number, number];
}

export function isPublicIpv4(ip: string): boolean {
  const octets = parseIpv4Octets(ip);
  if (!octets) return false;
  const [a, b] = octets;

  if (a === 0) return false; // 0.0.0.0/8
  if (a === 10) return false; // 10.0.0.0/8 (RFC1918)
  if (a === 100 && b >= 64 && b <= 127) return false; // 100.64.0.0/10 (CGNAT)
  if (a === 127) return false; // 127.0.0.0/8 (Loopback)
  if (a === 169 && b === 254) return false; // 169.254.0.0/16 (Link-local / Cloud metadata)
  if (a === 172 && b >= 16 && b <= 31) return false; // 172.16.0.0/12 (RFC1918)
  if (a === 192 && b === 0 && octets[2] === 0) return false; // 192.0.0.0/24
  if (a === 192 && b === 0 && octets[2] === 2) return false; // 192.0.2.0/24 (TEST-NET-1)
  if (a === 192 && b === 168) return false; // 192.168.0.0/16 (RFC1918)
  if (a === 198 && (b === 18 || b === 19)) return false; // 198.18.0.0/15 (Benchmarking)
  if (a >= 224) return false; // Multicast (224+) & Reserved (240+)

  return true;
}

function expandIpv6Words(rawIp: string): number[] | null {
  let ip = rawIp.trim().toLowerCase().replace(/^\[|\]$/g, '');
  const zoneIdx = ip.indexOf('%');
  if (zoneIdx !== -1) ip = ip.slice(0, zoneIdx);
  if (!ip.includes(':')) return null;

  // Handle embedded IPv4 suffix like ::ffff:127.0.0.1
  const lastColon = ip.lastIndexOf(':');
  const tail = ip.slice(lastColon + 1);
  if (tail.includes('.')) {
    const octets = parseIpv4Octets(tail);
    if (!octets) return null;
    const hi = ((octets[0] << 8) | octets[1]).toString(16);
    const lo = ((octets[2] << 8) | octets[3]).toString(16);
    ip = `${ip.slice(0, lastColon)}:${hi}:${lo}`;
  }

  const doubleColonParts = ip.split('::');
  if (doubleColonParts.length > 2) return null;

  const left = doubleColonParts[0] ? doubleColonParts[0].split(':').filter(Boolean) : [];
  const right =
    doubleColonParts.length === 2 && doubleColonParts[1]
      ? doubleColonParts[1].split(':').filter(Boolean)
      : [];

  const totalExplicit = left.length + right.length;
  if (doubleColonParts.length === 1 && totalExplicit !== 8) return null;
  if (doubleColonParts.length === 2 && totalExplicit > 7) return null;

  const missing = 8 - totalExplicit;
  const fullHex = [...left, ...Array<string>(missing).fill('0'), ...right];
  if (fullHex.length !== 8) return null;

  const words: number[] = [];
  for (const hex of fullHex) {
    if (!/^[0-9a-f]{1,4}$/.test(hex)) return null;
    words.push(parseInt(hex, 16));
  }
  return words;
}

export function isPublicIpv6(ip: string): boolean {
  const words = expandIpv6Words(ip);
  if (!words) return false;

  const isUnspecified = words.every((w) => w === 0);
  if (isUnspecified) return false; // ::

  const isLoopback = words.slice(0, 7).every((w) => w === 0) && words[7] === 1;
  if (isLoopback) return false; // ::1

  // IPv4-mapped (::ffff:a.b.c.d) or IPv4-compatible (::a.b.c.d)
  const isIpv4Mapped = words.slice(0, 5).every((w) => w === 0) && (words[5] === 0xffff || words[5] === 0);
  if (isIpv4Mapped) {
    const mappedIpv4 = [
      (words[6] >> 8) & 0xff,
      words[6] & 0xff,
      (words[7] >> 8) & 0xff,
      words[7] & 0xff,
    ].join('.');
    return isPublicIpv4(mappedIpv4);
  }

  // Unique Local Addresses fc00::/7 (includes AWS EC2 IMDSv2 fd00:ec2::254)
  if ((words[0] & 0xfe00) === 0xfc00) return false;

  // Link-local fe80::/10
  if ((words[0] & 0xffc0) === 0xfe80) return false;

  // Multicast ff00::/8
  if ((words[0] & 0xff00) === 0xff00) return false;

  return true;
}

export function isPublicSmtpIp(ip: string): boolean {
  const normalized = ip.trim().replace(/^\[|\]$/g, '');
  if (!normalized) return false;
  if (normalized.includes(':')) return isPublicIpv6(normalized);
  return isPublicIpv4(normalized);
}

function isObfuscatedNumericIp(host: string): boolean {
  // Pure decimal IP (e.g. 2130706433 or 0)
  if (/^\d+$/.test(host)) return true;
  // Hexadecimal IP anywhere in dotted form (e.g. 0x7f.0.0.1 or 0x7f000001)
  if (/^0x[0-9a-f]+$/i.test(host) || host.split('.').some((p) => /^0x[0-9a-f]+$/i.test(p))) {
    return true;
  }
  // Dotted octal or short IPv4 forms (e.g. 0177.0.0.1, 127.1, 10.1)
  const parts = host.split('.');
  if (parts.length >= 2 && parts.length <= 4 && parts.every((p) => /^\d+$/.test(p))) {
    if (parts.length < 4) return true;
    if (parts.some((p) => p.length > 1 && p.startsWith('0'))) return true;
  }
  return false;
}

export function validateSmtpHostFormat(
  rawHost: string
): { ok: true; normalizedHost: string } | { ok: false; reason: string } {
  if (/[\s\r\n\u200B-\u200D\uFEFF]/.test(rawHost)) {
    return {
      ok: false,
      reason: 'SMTP Host không được chứa khoảng trắng hoặc ký tự điều khiển.',
    };
  }

  const normalized = rawHost.trim().toLowerCase().replace(/\.+$/, '');
  if (!normalized) {
    return { ok: true, normalizedHost: '' };
  }
  if (normalized.length > 253) {
    return { ok: false, reason: 'SMTP Host tối đa 253 ký tự.' };
  }

  const unbracketed = normalized.replace(/^\[|\]$/g, '');

  // Check bracketed or literal IPv6
  if (unbracketed.includes(':')) {
    if (!expandIpv6Words(unbracketed)) {
      return { ok: false, reason: 'Địa chỉ IPv6 SMTP không hợp lệ.' };
    }
    if (!isPublicIpv6(unbracketed)) {
      return {
        ok: false,
        reason: 'SMTP Host không được trỏ tới địa chỉ loopback, nội bộ hoặc metadata.',
      };
    }
    return { ok: true, normalizedHost: unbracketed };
  }

  // Reject decimal/hex/octal/short IP bypass attempts
  if (isObfuscatedNumericIp(unbracketed)) {
    return {
      ok: false,
      reason: 'SMTP Host không được dùng IP dạng thập phân, bát phân, thập lục phân hoặc rút gọn.',
    };
  }

  // Standard dotted IPv4
  if (parseIpv4Octets(unbracketed)) {
    if (!isPublicIpv4(unbracketed)) {
      return {
        ok: false,
        reason: 'SMTP Host không được trỏ tới địa chỉ mạng nội bộ, loopback hoặc metadata.',
      };
    }
    return { ok: true, normalizedHost: unbracketed };
  }

  // Hostname checks
  if (
    BLOCKED_SMTP_HOST_NAMES.has(unbracketed) ||
    unbracketed.endsWith('.localhost') ||
    unbracketed.endsWith('.internal') ||
    unbracketed.endsWith('.local')
  ) {
    return {
      ok: false,
      reason: 'SMTP Host không được trỏ tới địa chỉ loopback hoặc metadata nội bộ.',
    };
  }

  const labels = unbracketed.split('.');
  if (labels.length < 2 || !labels.every((label) => HOSTNAME_LABEL_REGEX.test(label))) {
    return { ok: false, reason: 'SMTP Host phải là tên miền SMTP hoặc IP công khai hợp lệ.' };
  }

  return { ok: true, normalizedHost: unbracketed };
}
