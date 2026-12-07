import 'server-only';

/**
 * Redacts raw secrets, base64-encoded secrets, Google API keys, and query-param keys
 * from error messages or diagnostic strings before returning or logging them.
 */
export function redactSensitiveText(
  input: string,
  secrets: readonly (string | undefined | null)[] = []
): string {
  let output = String(input ?? '');

  for (const secret of secrets) {
    const value = secret?.trim();
    if (!value || value.length < 4) continue;
    output = output.split(value).join('***');

    const b64 = Buffer.from(value, 'utf8').toString('base64');
    if (b64.length >= 6) {
      output = output.split(b64).join('***');
    }
  }

  output = output.replace(/AIza[0-9A-Za-z_-]{10,}/g, '***');
  output = output.replace(/([?&]key=)[^&\s]+/gi, '$1***');
  return output;
}
