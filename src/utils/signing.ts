import crypto from 'crypto';

const SIGNING_SECRET = process.env.JWT_SECRET || 'change-me-in-production';

/**
 * Create a signed payload using HMAC-SHA256
 */
export function createSignedPayload(data: any): string {
  const payload = JSON.stringify(data);
  const signature = crypto
    .createHmac('sha256', SIGNING_SECRET)
    .update(payload)
    .digest('hex');

  return JSON.stringify({
    payload: Buffer.from(payload).toString('base64'),
    signature,
    algorithm: 'HS256',
  });
}

/**
 * Verify a signed payload
 */
export function verifySignedPayload(signedPayload: string): any | null {
  try {
    const { payload, signature, algorithm } = JSON.parse(signedPayload);

    if (algorithm !== 'HS256') {
      return null;
    }

    const decodedPayload = Buffer.from(payload, 'base64').toString('utf-8');
    const expectedSignature = crypto
      .createHmac('sha256', SIGNING_SECRET)
      .update(decodedPayload)
      .digest('hex');

    if (signature !== expectedSignature) {
      return null;
    }

    return JSON.parse(decodedPayload);
  } catch (error) {
    return null;
  }
}
