import assert from 'node:assert/strict';
import {
  decryptSecret,
  encryptSecret,
  maskSecretForDisplay,
} from '../src/server/crypto/secretBox';
import { redactSensitiveText } from '../src/server/crypto/redact';
import { assertSafeSmtpHost } from '../src/server/security/smtpHostGuard';
import { isPublicSmtpIp, validateSmtpHostFormat } from '../src/shared/security/smtpHostValidation';
import {
  saveGeminiIntegrationSchema,
  saveSmtpIntegrationSchema,
  testSmtpEmailSchema,
} from '../src/features/system-settings/schemas/integrationsInput';

async function main() {
  if (!process.env.INTEGRATIONS_ENCRYPTION_KEY && !process.env.SUPABASE_SERVICE_ROLE_KEY && !process.env.DATABASE_URL) {
    process.env.INTEGRATIONS_ENCRYPTION_KEY = 'verify-only-test-key-material-32bytes!';
  }

  // 1. AES-256-GCM round-trip & unique IV per call
  const sampleKey = 'AIzaSyTestSecretKeyExample1234567890';
  const enc1 = encryptSecret(sampleKey, 'gemini_api_key');
  const enc2 = encryptSecret(sampleKey, 'gemini_api_key');
  assert.notEqual(enc1, enc2, 'Each encryption must use a fresh random 12-byte IV');
  assert.equal(decryptSecret(enc1, 'gemini_api_key'), sampleKey);
  assert.equal(decryptSecret(enc2, 'gemini_api_key'), sampleKey);

  // 2. AAD mismatch & tampering rejection
  assert.equal(decryptSecret(enc1, 'smtp_pass'), null, 'Cross-key AAD swap must be rejected');
  const parts = enc1.split(':');
  parts[3] = Buffer.from('tampered-payload').toString('base64');
  assert.equal(decryptSecret(parts.join(':'), 'gemini_api_key'), null, 'Tampered ciphertext must fail cleanly');
  assert.equal(decryptSecret('invalid-format', 'gemini_api_key'), null);

  // 3. Masking never leaks full secret
  assert.equal(maskSecretForDisplay(sampleKey), '••••••••7890');
  assert.equal(maskSecretForDisplay('short'), '••••••••');
  assert.equal(maskSecretForDisplay('   '), '');

  // 4. Redaction helper strips raw secrets, base64 secrets, Google keys, and query keys
  const smtpSecret = 'UltraSecretPass#9988';
  const b64Secret = Buffer.from(smtpSecret, 'utf8').toString('base64');
  const rawErr = `AUTH failed for ${smtpSecret} (token ${b64Secret}) at https://generativelanguage.googleapis.com?key=AIzaSy1234567890abcdefg`;
  const redacted = redactSensitiveText(rawErr, [smtpSecret]);
  assert.equal(redacted.includes(smtpSecret), false);
  assert.equal(redacted.includes(b64Secret), false);
  assert.equal(redacted.includes('AIzaSy'), false);
  assert.equal(redacted.includes('key=***'), true);

  // 5. Gemini validation: path traversal, XSS, spaces, invisible Unicode/BOM
  for (const badModel of ['../admin', '<script>alert(1)</script>', 'gemini\r\nmodel', 'bad model']) {
    assert.equal(saveGeminiIntegrationSchema.safeParse({ model: badModel }).success, false, `Bad model ${badModel} must be rejected`);
  }
  for (const badKey of ['AIza bad key', 'AIza\u200BzeroWidth', 'AIza\uFEFFBomKey', 'AIza\nNewline']) {
    assert.equal(saveGeminiIntegrationSchema.safeParse({ apiKey: badKey }).success, false, `Invisible/whitespace API key ${JSON.stringify(badKey)} must be rejected`);
  }
  assert.equal(
    saveGeminiIntegrationSchema.safeParse({ model: 'gemini-3.5-flash-lite', fallbackModel: 'gemini-3.5-flash' }).success,
    true
  );

  // 6. Comprehensive SSRF IP & obfuscated host validation
  const ssrfHosts = [
    'localhost',
    'sub.localhost',
    'localhost.localdomain',
    '0.0.0.0',
    '127.0.0.1',
    '127.255.255.254',
    '10.0.0.1',
    '172.16.0.1',
    '172.31.255.254',
    '192.168.1.1',
    '100.64.0.1',
    '169.254.169.254',
    'metadata.google.internal',
    'metadata.goog',
    'metadata.azure.internal',
    'printer.local',
    'redis.internal',
    '2130706433', // Decimal 127.0.0.1
    '2852039166', // Decimal 169.254.169.254
    '0177.0.0.1', // Octal 127.0.0.1
    '0x7f.0.0.1', // Hex 127.0.0.1
    '127.1',      // Short IPv4
    '::1',
    '[::1]',
    '::ffff:127.0.0.1',
    '::ffff:169.254.169.254',
    '::ffff:7f00:1',
    'fc00::1',
    'fd00:ec2::254', // AWS EC2 IMDSv2 IPv6
    'fe80::1',
  ];
  for (const dangerousHost of ssrfHosts) {
    assert.equal(
      saveSmtpIntegrationSchema.safeParse({ host: dangerousHost }).success,
      false,
      `SSRF SMTP host ${dangerousHost} must be blocked`
    );
  }
  assert.equal(validateSmtpHostFormat('smtp.gmail.com').ok, true);
  assert.equal(isPublicSmtpIp('74.125.140.109'), true);
  assert.equal(isPublicSmtpIp('fd00:ec2::254'), false);

  // 7. DNS Rebinding Guard: mock resolver + live check
  await assert.rejects(
    () =>
      assertSafeSmtpHost('rebind.attacker.example', {
        requireDnsResolution: true,
        lookupFn: async () => [{ address: '127.0.0.1', family: 4 }],
      }),
    /nội bộ\/loopback/
  );
  await assert.rejects(
    () =>
      assertSafeSmtpHost('rebind-aws.attacker.example', {
        requireDnsResolution: true,
        lookupFn: async () => [{ address: 'fd00:ec2::254', family: 6 }],
      }),
    /nội bộ\/loopback/
  );
  const resolvedGood = await assertSafeSmtpHost('smtp.gmail.com', {
    requireDnsResolution: true,
    lookupFn: async () => [{ address: '142.250.10.108', family: 4 }],
  });
  assert.equal(resolvedGood, 'smtp.gmail.com');

  // 8. RFC 5322 Display-Name quote-breakout, CR/LF, ports & emails
  assert.equal(saveSmtpIntegrationSchema.safeParse({ port: '0' }).success, false);
  assert.equal(saveSmtpIntegrationSchema.safeParse({ port: '65536' }).success, false);
  assert.equal(saveSmtpIntegrationSchema.safeParse({ host: 'smtp.gmail.com', port: '587', secure: 'auto' }).success, true);
  for (const evilName of ['CIC\r\nBcc: evil@x.test', 'CIC" <evil@attacker.com>, "Fake', 'CIC\\Quote', 'Admin\x00Null']) {
    assert.equal(saveSmtpIntegrationSchema.safeParse({ fromName: evilName }).success, false, `Evil fromName ${evilName} must fail`);
  }
  assert.equal(saveSmtpIntegrationSchema.safeParse({ fromName: 'CIC Technology & Consultancy' }).success, true);
  assert.equal(testSmtpEmailSchema.safeParse({ recipientEmail: 'admin@cic.com.vn' }).success, true);
  assert.equal(testSmtpEmailSchema.safeParse({ recipientEmail: 'bad\r\n@cic.com.vn' }).success, false);

  console.log('ALL 55+ INTEGRATIONS ADVERSARIAL CRYPTO, SSRF, DNS-REBIND & HEADER INJECTION ASSERTIONS PASSED!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
