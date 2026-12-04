import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config.ts';

export interface AccessTokenPayload {
  sub: string;
  role: 'PARTICIPANT' | 'ORGANIZER' | 'SUPERUSER';
  email: string;
  type: 'access';
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function sha256Hex(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

export function safeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function signAccessToken(payload: Omit<AccessTokenPayload, 'type'>): string {
  return jwt.sign({ ...payload, type: 'access' }, config.jwtAccessSecret, {
    expiresIn: config.accessTokenTtl as jwt.SignOptions['expiresIn'],
  });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const decoded = jwt.verify(token, config.jwtAccessSecret) as AccessTokenPayload;
  if (!decoded || decoded.type !== 'access' || !decoded.sub) {
    throw new Error('Invalid access token');
  }
  return decoded;
}

export function generateOpaqueToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('hex');
}

export function generatePassCode(prefix = 'EVH'): string {
  const num = crypto.randomInt(1000, 9999);
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `${prefix}-${num}-${suffix}`;
}

export function deriveQrToken(registrationId: string, passCode: string, qrSalt: string): string {
  return crypto
    .createHmac('sha256', config.qrSigningSecret)
    .update(`${registrationId}:${passCode}:${qrSalt}`)
    .digest('hex');
}

export function buildQrPayload(passCode: string, qrToken: string): string {
  return `EVH1:${passCode}:${qrToken}`;
}

export function parseQrInput(rawInput: string): { passCode?: string; token?: string } {
  const trimmed = rawInput.trim();
  if (trimmed.startsWith('EVH1:')) {
    const parts = trimmed.split(':');
    if (parts.length === 3 && parts[1] && parts[2]) {
      return { passCode: parts[1].toUpperCase(), token: parts[2] };
    }
  }
  return { token: trimmed };
}
