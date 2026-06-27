import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';

/**
 * Generate a random license code (64 character hex string)
 */
export function generateLicenseCode(): string {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Generate a random one-time token (96 character hex string)
 */
export function generateToken(): string {
  return crypto.randomBytes(48).toString('hex');
}

/**
 * Hash a code or token using SHA-256
 */
export function hashCode(code: string): string {
  return crypto.createHash('sha256').update(code).digest('hex');
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/**
 * Generate a 104-character unique device cipher
 */
const CHARSET_104 = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+-=[]{}|;:,.<>?/~';

export function generateDeviceCipher(): { cipher: Record<string, number>; reverseCipher: Record<number, string> } {
  const cipher: Record<string, number> = {};
  const reverseCipher: Record<number, string> = {};

  for (let i = 0; i < CHARSET_104.length; i++) {
    const char = CHARSET_104[i];
    const randomValue = crypto.randomInt(0, 65536); // 16-bit number

    cipher[char] = randomValue;
    reverseCipher[randomValue] = char;
  }

  return { cipher, reverseCipher };
}

/**
 * Verify API key against stored hash
 */
export async function verifyApiKey(projectId: string, apiKey: string): Promise<any> {
  const { prisma } = require('../index');
  const keyHash = crypto.createHash('sha256').update(apiKey).digest('hex');

  const apiKeyRecord = await prisma.apiKey.findUnique({
    where: { keyHash },
  });

  if (!apiKeyRecord || apiKeyRecord.projectId !== projectId || apiKeyRecord.revoked) {
    return null;
  }

  const project = await prisma.project.findUnique({
    where: { id: projectId },
  });

  return project;
}
