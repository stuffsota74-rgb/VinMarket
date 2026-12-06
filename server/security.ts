import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function generateSixDigitCode(): string {
  return String(crypto.randomInt(100000, 999999));
}

export function timingSafeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function isValidVinSchoolEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  return /^[a-z0-9._%+-]+@(stu\.)?vinschool\.edu\.vn$/.test(normalized);
}

export function isValidVinSchoolStudentEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  return /^[a-z0-9._%+-]+@stu\.vinschool\.edu\.vn$/.test(normalized);
}

export interface ModerationScanResult {
  flagged: boolean;
  severity: 'low' | 'medium' | 'high' | 'critical';
  reason: string;
  category: string;
}

const CRITICAL_PATTERNS: Array<{ pattern: RegExp; reason: string; category: string }> = [
  { pattern: /<\s*script|javascript:|onerror\s*=|onload\s*=|union\s+select|drop\s+table/i, reason: 'Suspicious script or injection payload detected', category: 'security_exploit' },
  { pattern: /\b(knife|blade|weapon|taser|pepper\s*spray|firearm|gun|ammunition|explosive|firework)\b/i, reason: 'Prohibited dangerous weapon or hazardous item', category: 'dangerous_item' },
  { pattern: /\b(vape|e-cig|nicotine|cigarette|alcohol|beer|vodka|wine|cannabis|marijuana|drug|steroid)\b/i, reason: 'Prohibited age-restricted or controlled substance', category: 'prohibited_item' },
];

const HIGH_PATTERNS: Array<{ pattern: RegExp; reason: string; category: string }> = [
  { pattern: /\b(free\s*robux|telegram\s*@|whatsapp\s*me|wire\s*transfer|crypto\s*wallet|gift\s*card\s*code|cheat\s*sheet|exam\s*leak|answer\s*key\s*leak)\b/i, reason: 'Potential scam, academic dishonesty, or off-platform payment bypass', category: 'fraud_scam' },
  { pattern: /\b(idiot|loser|ugly|stupid|kill\s*yourself|harass|bully)\b/i, reason: 'Offensive language or harassment detected', category: 'harassment' },
];

export function scanContentForViolations(fields: Array<string | undefined | null>): ModerationScanResult {
  const combined = fields.filter(Boolean).join(' ').trim();
  if (!combined) {
    return { flagged: false, severity: 'low', reason: '', category: '' };
  }

  for (const rule of CRITICAL_PATTERNS) {
    if (rule.pattern.test(combined)) {
      return {
        flagged: true,
        severity: 'critical',
        reason: rule.reason,
        category: rule.category,
      };
    }
  }

  for (const rule of HIGH_PATTERNS) {
    if (rule.pattern.test(combined)) {
      return {
        flagged: true,
        severity: 'high',
        reason: rule.reason,
        category: rule.category,
      };
    }
  }

  return { flagged: false, severity: 'low', reason: '', category: '' };
}

export function saveValidatedBase64Image(dataUrl: string, uploadsDir: string): string {
  const match = /^data:(image\/(png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl.trim());
  if (!match) {
    throw new Error('Invalid image format. Only PNG, JPEG, and WebP images are supported.');
  }

  const extRaw = match[2];
  const ext = extRaw === 'jpeg' ? 'jpg' : extRaw;
  const buffer = Buffer.from(match[3], 'base64');

  if (buffer.length === 0 || buffer.length > 3 * 1024 * 1024) {
    throw new Error('Image file must be under 3 MB.');
  }

  // Verify magic bytes
  const isPng = buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  const isJpg = buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isWebp =
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';

  if ((ext === 'png' && !isPng) || (ext === 'jpg' && !isJpg) || (ext === 'webp' && !isWebp)) {
    throw new Error('Image file content does not match its declared type.');
  }

  fs.mkdirSync(uploadsDir, { recursive: true });
  const filename = `item_${Date.now()}_${crypto.randomBytes(6).toString('hex')}.${ext}`;
  const targetPath = path.resolve(uploadsDir, filename);
  if (!targetPath.startsWith(path.resolve(uploadsDir) + path.sep)) {
    throw new Error('Invalid upload path.');
  }

  fs.writeFileSync(targetPath, buffer);
  return `/uploads/${filename}`;
}

export function sanitizeImageUrl(url: string): string | null {
  const trimmed = url.trim();
  if (trimmed.startsWith('/src/assets/images/') || trimmed.startsWith('/uploads/')) {
    if (trimmed.includes('..')) return null;
    return trimmed;
  }
  return null;
}

export function calculatePlatformFee(grossAmount: number): number {
  if (grossAmount < 100000) return 0;
  return Math.min(15000, Math.round(grossAmount * 0.02));
}
