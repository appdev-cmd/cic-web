import assert from 'node:assert/strict';
import {
  decryptSecret,
  encryptSecret,
  maskSecretForDisplay,
} from '../src/server/crypto/secretBox';
import {
  saveGeminiIntegrationSchema,
  saveSmtpIntegrationSchema,
  testSmtpEmailSchema,
} from '../src/features/system-settings/schemas/integrationsInput';

function main() {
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

  // 4. Schema security assertions: model path traversal, SSRF hosts, CR/LF injection
  assert.equal(
    saveGeminiIntegrationSchema.safeParse({ model: '../admin' }).success,
    false,
    'Model path traversal must fail validation'
  );
  assert.equal(
    saveGeminiIntegrationSchema.safeParse({ model: 'gemini-2.5-flash', fallbackModel: 'gemini-flash-lite-latest' }).success,
    true
  );

  for (const dangerousHost of ['169.254.169.254', 'localhost', '127.0.0.1', '[::1]', 'metadata.google.internal']) {
    assert.equal(
      saveSmtpIntegrationSchema.safeParse({ host: dangerousHost }).success,
      false,
      `SSRF SMTP host ${dangerousHost} must be blocked`
    );
  }
  assert.equal(saveSmtpIntegrationSchema.safeParse({ host: 'smtp.gmail.com', port: '587', secure: 'auto' }).success, true);
  assert.equal(saveSmtpIntegrationSchema.safeParse({ port: '99999' }).success, false, 'Out-of-range port must fail');

  assert.equal(
    saveSmtpIntegrationSchema.safeParse({ fromName: 'CIC\r\nBcc: attacker@evil.test' }).success,
    false,
    'CR/LF header injection in fromName must be blocked'
  );
  assert.equal(
    testSmtpEmailSchema.safeParse({ recipientEmail: 'admin@cic.com.vn' }).success,
    true
  );
  assert.equal(
    testSmtpEmailSchema.safeParse({ recipientEmail: 'bad\r\n@cic.com.vn' }).success,
    false
  );

  console.log('ALL 15 INTEGRATIONS CRYPTO & VALIDATION SECURITY ASSERTIONS PASSED!');
}

main();
