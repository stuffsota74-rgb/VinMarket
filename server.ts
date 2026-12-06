import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth as getFirebaseAdminAuth } from 'firebase-admin/auth';
import { db, initDatabase } from './server/db.ts';
import {
  generateSessionToken,
  generateSixDigitCode,
  hashPassword,
  hashToken,
  isValidVinSchoolEmail,
  isValidVinSchoolStudentEmail,
  sanitizeImageUrl,
  saveValidatedBase64Image,
  scanContentForViolations,
  timingSafeEqualString,
  verifyPassword,
} from './server/security.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = path.resolve(__dirname, 'uploads');
const PORT = 3000;

function getFirebaseProjectId(): string | null {
  try {
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) return null;
    const parsed = JSON.parse(fs.readFileSync(configPath, 'utf8')) as { projectId?: string };
    if (!parsed.projectId || parsed.projectId === 'remixed-project-id') return null;
    return parsed.projectId;
  } catch {
    return null;
  }
}

function getFirebaseAuthVerifier() {
  const projectId = getFirebaseProjectId();
  if (!projectId) return null;
  const fbApp = getApps().length ? getApp() : initializeApp({ projectId });
  return getFirebaseAdminAuth(fbApp);
}

initDatabase();

interface AuthenticatedUser {
  id: number;
  email: string;
  full_name: string;
  campus: string;
  grade: string;
  avatar_url: string;
  role: 'student' | 'admin';
  is_verified: number;
  verification_status: 'unverified' | 'pending' | 'verified';
  penalty_level: 'none' | 'warning' | 'listing_restricted' | 'temp_suspended' | 'long_suspended' | 'banned';
  suspended_until: string | null;
  suspension_reason: string;
  rating_avg: number;
  rating_count: number;
  created_at: string;
}

interface AuthedRequest extends Request {
  user?: AuthenticatedUser;
  tokenHash?: string;
}

function refreshExpiredSuspension(user: AuthenticatedUser): AuthenticatedUser {
  if (
    (user.penalty_level === 'temp_suspended' || user.penalty_level === 'long_suspended' || user.penalty_level === 'listing_restricted') &&
    user.suspended_until
  ) {
    const expiry = Date.parse(user.suspended_until);
    if (!Number.isNaN(expiry) && Date.now() > expiry) {
      db.prepare(`
        UPDATE users SET penalty_level = 'none', suspended_until = NULL, suspension_reason = '' WHERE id = ?
      `).run(user.id);
      db.prepare(`
        INSERT INTO moderation_actions (user_id, action_type, reason) VALUES (?, 'reinstated', 'Temporary restriction period completed automatically.')
      `).run(user.id);
      return {
        ...user,
        penalty_level: 'none',
        suspended_until: null,
        suspension_reason: '',
      };
    }
  }
  return user;
}

function getUserByBearerToken(req: Request): { user: AuthenticatedUser; tokenHash: string } | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const rawToken = authHeader.slice(7).trim();
  if (!rawToken) return null;
  const tokenHash = hashToken(rawToken);
  const session = db
    .prepare('SELECT user_id, expires_at FROM sessions WHERE token_hash = ?')
    .get(tokenHash) as { user_id: number; expires_at: string } | undefined;

  if (!session) return null;
  if (Date.parse(session.expires_at) < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }

  const row = db
    .prepare(
      `SELECT id, email, full_name, campus, grade, avatar_url, role, is_verified, verification_status,
              penalty_level, suspended_until, suspension_reason, rating_avg, rating_count, created_at
       FROM users WHERE id = ?`
    )
    .get(session.user_id) as AuthenticatedUser | undefined;

  if (!row) return null;
  return { user: refreshExpiredSuspension(row), tokenHash };
}

function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const result = getUserByBearerToken(req);
  if (result) {
    req.user = result.user;
    req.tokenHash = result.tokenHash;
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const result = getUserByBearerToken(req);
  if (!result) {
    res.status(401).json({ error: 'Please sign in with your VinSchool account to continue.' });
    return;
  }
  req.user = result.user;
  req.tokenHash = result.tokenHash;
  next();
}

function isAccountSuspended(user: AuthenticatedUser): boolean {
  return user.penalty_level === 'temp_suspended' || user.penalty_level === 'long_suspended' || user.penalty_level === 'banned';
}

function requireActiveVerifiedStudent(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (isAccountSuspended(req.user)) {
    res.status(403).json({
      error: 'Your account is currently suspended.',
      suspended: true,
      penalty_level: req.user.penalty_level,
      suspended_until: req.user.suspended_until,
      suspension_reason: req.user.suspension_reason,
    });
    return;
  }
  if (!req.user.is_verified) {
    res.status(403).json({
      error: 'Please verify your VinSchool student email (@stu.vinschool.edu.vn) before buying or selling items.',
      verificationRequired: true,
    });
    return;
  }
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (req.user.role !== 'admin') {
    res.status(403).json({ error: 'Authorized VinSchool staff administrator access required.' });
    return;
  }
  next();
}

function createSessionForUser(userId: number): string {
  const token = generateSessionToken();
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(tokenHash, userId, expiresAt);
  return token;
}

function getUserPrefs(userId: number) {
  db.prepare('INSERT OR IGNORE INTO user_preferences (user_id) VALUES (?)').run(userId);
  return db.prepare('SELECT * FROM user_preferences WHERE user_id = ?').get(userId);
}

function applyAutomatedPenalty(userId: number, reason: string, severity: 'high' | 'critical'): string {
  const user = db.prepare('SELECT penalty_level FROM users WHERE id = ?').get(userId) as { penalty_level: string } | undefined;
  let nextPenalty: 'warning' | 'listing_restricted' | 'temp_suspended' | 'long_suspended' = 'warning';
  let durationDays: number | null = null;
  let expiresAt: string | null = null;

  if (severity === 'critical') {
    nextPenalty = 'temp_suspended';
    durationDays = 7;
    expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  } else if (user?.penalty_level === 'warning') {
    nextPenalty = 'listing_restricted';
    durationDays = 3;
    expiresAt = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();
  }

  db.prepare(`
    UPDATE users SET penalty_level = ?, suspended_until = ?, suspension_reason = ? WHERE id = ?
  `).run(nextPenalty, expiresAt, reason, userId);

  db.prepare(`
    INSERT INTO moderation_actions (user_id, action_type, reason, duration_days, expires_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(
    userId,
    nextPenalty === 'warning' ? 'warning' : nextPenalty === 'listing_restricted' ? 'listing_restriction' : 'temp_suspension',
    `Automated safety filter: ${reason}`,
    durationDays,
    expiresAt
  );

  return nextPenalty;
}

function safeParseImages(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((u): u is string => typeof u === 'string' && sanitizeImageUrl(u) !== null);
  } catch {
    return [];
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '6mb' }));
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  app.use('/uploads', express.static(UPLOADS_DIR));

  // ---------- AUTH & VERIFICATION ----------

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const prefs = getUserPrefs(user.id);
    res.json({ user, preferences: prefs });
  });

  app.get('/api/auth/demo-students', (_req: Request, res: Response) => {
    const students = db
      .prepare(
        `SELECT id, email, full_name, campus, grade, is_verified, verification_status, penalty_level, rating_avg
         FROM users WHERE is_demo_student = 1 AND role = 'student' ORDER BY id ASC`
      )
      .all();
    res.json({ students });
  });

  app.post('/api/auth/student-switch', (req: Request, res: Response) => {
    const userId = Number(req.body?.userId);
    if (!Number.isInteger(userId) || userId <= 0) {
      res.status(400).json({ error: 'Invalid student selection.' });
      return;
    }
    const student = db
      .prepare(
        `SELECT id, email, full_name, campus, grade, avatar_url, role, is_verified, verification_status,
                penalty_level, suspended_until, suspension_reason, rating_avg, rating_count, created_at
         FROM users WHERE id = ? AND is_demo_student = 1 AND role = 'student'`
      )
      .get(userId) as AuthenticatedUser | undefined;

    if (!student) {
      res.status(404).json({ error: 'Sample student profile not found.' });
      return;
    }

    const refreshed = refreshExpiredSuspension(student);
    const token = createSessionForUser(refreshed.id);
    const prefs = getUserPrefs(refreshed.id);
    res.json({ token, user: refreshed, preferences: prefs });
  });

  app.post('/api/auth/google', async (req: Request, res: Response) => {
    const idToken = String(req.body?.idToken ?? '').trim();
    const campus = String(req.body?.campus ?? 'Times City').trim();
    const grade = String(req.body?.grade ?? 'Grade 10').trim();

    if (!idToken) {
      res.status(400).json({ error: 'Google ID token is required.' });
      return;
    }

    const fbAuth = getFirebaseAuthVerifier();
    if (!fbAuth) {
      res.status(503).json({ error: 'Google Sign-In is not configured yet.' });
      return;
    }

    try {
      const decoded = await fbAuth.verifyIdToken(idToken);
      const email = String(decoded.email ?? '').trim().toLowerCase();
      if (!email || !decoded.email_verified) {
        res.status(403).json({ error: 'A verified Google account email is required.' });
        return;
      }
      if (!isValidVinSchoolStudentEmail(email)) {
        res.status(403).json({ error: 'Only @stu.vinschool.edu.vn student Google accounts are allowed to sign in.' });
        return;
      }

      const safeCampus = campus.length >= 2 && campus.length <= 60 ? campus : 'Times City';
      const safeGrade = grade.length >= 2 && grade.length <= 40 ? grade : 'Grade 10';
      const googleName = String(decoded.name ?? '').trim().slice(0, 80) || email.split('@')[0];
      const googlePhoto =
        typeof decoded.picture === 'string' && decoded.picture.startsWith('https://')
          ? decoded.picture.slice(0, 500)
          : '';

      const scan = scanContentForViolations([googleName, email]);
      if (scan.flagged) {
        res.status(400).json({ error: 'Sign-in blocked by safety validation.' });
        return;
      }

      let existing = db
        .prepare(
          `SELECT id, email, full_name, campus, grade, avatar_url, role, is_verified, verification_status,
                  penalty_level, suspended_until, suspension_reason, rating_avg, rating_count, created_at
           FROM users WHERE email = ?`
        )
        .get(email) as AuthenticatedUser | undefined;

      if (!existing) {
        const randomHash = hashPassword(crypto.randomBytes(24).toString('hex'));
        const result = db
          .prepare(
            `INSERT INTO users (email, password_hash, full_name, campus, grade, avatar_url, role, is_verified, verification_status)
             VALUES (?, ?, ?, ?, ?, ?, 'student', 1, 'verified')`
          )
          .run(email, randomHash, googleName, safeCampus, safeGrade, googlePhoto);

        const newId = Number(result.lastInsertRowid);
        db.prepare('INSERT INTO user_preferences (user_id) VALUES (?)').run(newId);
        existing = db
          .prepare(
            `SELECT id, email, full_name, campus, grade, avatar_url, role, is_verified, verification_status,
                    penalty_level, suspended_until, suspension_reason, rating_avg, rating_count, created_at
             FROM users WHERE id = ?`
          )
          .get(newId) as AuthenticatedUser;
      } else {
        db.prepare(
          `UPDATE users
           SET is_verified = 1,
               verification_status = 'verified',
               avatar_url = CASE WHEN avatar_url = '' THEN ? ELSE avatar_url END
           WHERE id = ?`
        ).run(googlePhoto, existing.id);

        existing = db
          .prepare(
            `SELECT id, email, full_name, campus, grade, avatar_url, role, is_verified, verification_status,
                    penalty_level, suspended_until, suspension_reason, rating_avg, rating_count, created_at
             FROM users WHERE id = ?`
          )
          .get(existing.id) as AuthenticatedUser;
      }

      const user = refreshExpiredSuspension(existing);
      const token = createSessionForUser(user.id);
      const prefs = getUserPrefs(user.id);
      res.json({ token, user, preferences: prefs });
    } catch {
      res.status(401).json({ error: 'Could not verify Google Sign-In session. Please try again.' });
    }
  });

  app.post('/api/auth/register', (_req: Request, res: Response) => {
    res.status(410).json({
      error: 'Registration is closed. Please sign in with Google using your @stu.vinschool.edu.vn account.',
    });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    if (!isValidVinSchoolStudentEmail(email)) {
      res.status(400).json({ error: 'Only @stu.vinschool.edu.vn student email addresses are allowed to sign in.' });
      return;
    }

    const row = db
      .prepare(
        `SELECT id, email, password_hash, full_name, campus, grade, avatar_url, role, is_verified, verification_status,
                penalty_level, suspended_until, suspension_reason, rating_avg, rating_count, created_at
         FROM users WHERE email = ?`
      )
      .get(email) as (AuthenticatedUser & { password_hash: string }) | undefined;

    if (!row || !verifyPassword(password, row.password_hash)) {
      res.status(401).json({ error: 'Invalid VinSchool email or password.' });
      return;
    }

    const { password_hash: _ph, ...userOnly } = row;
    const user = refreshExpiredSuspension(userOnly);
    const token = createSessionForUser(user.id);
    const prefs = getUserPrefs(user.id);

    res.json({ token, user, preferences: prefs });
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res: Response) => {
    if (req.tokenHash) {
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(req.tokenHash);
    }
    res.json({ ok: true });
  });

  app.post('/api/auth/verify-email', requireAuth, (req: AuthedRequest, res: Response) => {
    const code = String(req.body?.code ?? '').trim();
    const user = req.user!;
    if (!/^\d{6}$/.test(code)) {
      res.status(400).json({ error: 'Please enter a valid 6-digit verification code.' });
      return;
    }

    const record = db
      .prepare(
        `SELECT id, code_hash, expires_at FROM verification_codes
         WHERE email = ? AND purpose = 'verify_email' AND used = 0
         ORDER BY id DESC LIMIT 1`
      )
      .get(user.email) as { id: number; code_hash: string; expires_at: string } | undefined;

    if (!record || Date.parse(record.expires_at) < Date.now() || !timingSafeEqualString(hashToken(code), record.code_hash)) {
      res.status(400).json({ error: 'Verification code is invalid or expired.' });
      return;
    }

    db.prepare('UPDATE verification_codes SET used = 1 WHERE id = ?').run(record.id);
    db.prepare(`UPDATE users SET is_verified = 1, verification_status = 'verified' WHERE id = ?`).run(user.id);

    const updated = db
      .prepare(
        `SELECT id, email, full_name, campus, grade, avatar_url, role, is_verified, verification_status,
                penalty_level, suspended_until, suspension_reason, rating_avg, rating_count, created_at
         FROM users WHERE id = ?`
      )
      .get(user.id);
    res.json({ user: updated });
  });

  app.post('/api/auth/resend-verification', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const code = generateSixDigitCode();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    db.prepare(
      `INSERT INTO verification_codes (email, code_hash, preview_code, purpose, expires_at) VALUES (?, ?, ?, 'verify_email', ?)`
    ).run(user.email, hashToken(code), code, expiresAt);
    res.json({ ok: true, message: `Fresh verification code sent to ${user.email}.` });
  });

  app.post('/api/auth/forgot-password', (req: Request, res: Response) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    if (!isValidVinSchoolStudentEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid @stu.vinschool.edu.vn student email address.' });
      return;
    }
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      const code = generateSixDigitCode();
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      db.prepare(
        `INSERT INTO verification_codes (email, code_hash, preview_code, purpose, expires_at) VALUES (?, ?, ?, 'reset_password', ?)`
      ).run(email, hashToken(code), code, expiresAt);
    }
    res.json({ ok: true, message: `If an account exists for ${email}, a 6-digit reset code was delivered to Campus Mail.` });
  });

  app.post('/api/auth/reset-password', (req: Request, res: Response) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const code = String(req.body?.code ?? '').trim();
    const newPassword = String(req.body?.newPassword ?? '');

    if (!isValidVinSchoolStudentEmail(email) || !/^\d{6}$/.test(code) || newPassword.length < 8) {
      res.status(400).json({ error: 'Valid @stu.vinschool.edu.vn email, 6-digit code, and 8+ character password are required.' });
      return;
    }

    const record = db
      .prepare(
        `SELECT id, code_hash, expires_at FROM verification_codes
         WHERE email = ? AND purpose = 'reset_password' AND used = 0
         ORDER BY id DESC LIMIT 1`
      )
      .get(email) as { id: number; code_hash: string; expires_at: string } | undefined;

    if (!record || Date.parse(record.expires_at) < Date.now() || !timingSafeEqualString(hashToken(code), record.code_hash)) {
      res.status(400).json({ error: 'Reset code is invalid or expired.' });
      return;
    }

    const user = db.prepare('SELECT id FROM users WHERE email = ?').get(email) as { id: number } | undefined;
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }

    db.prepare('UPDATE verification_codes SET used = 1 WHERE id = ?').run(record.id);
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(newPassword), user.id);
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id);

    res.json({ ok: true, message: 'Password reset successfully. Please sign in with your new password.' });
  });

  app.get('/api/auth/sandbox-inbox', (req: Request, res: Response) => {
    const email = String(req.query.email ?? '').trim().toLowerCase();
    const rows = email
      ? db
          .prepare(
            `SELECT id, email, preview_code, purpose, expires_at, created_at
             FROM verification_codes WHERE email = ? AND used = 0 ORDER BY id DESC LIMIT 5`
          )
          .all(email)
      : db
          .prepare(
            `SELECT id, email, preview_code, purpose, expires_at, created_at
             FROM verification_codes WHERE used = 0 ORDER BY id DESC LIMIT 8`
          )
          .all();
    res.json({ messages: rows });
  });

  // ---------- STAFF ADMIN SETUP & LOGIN ----------

  app.get('/api/auth/admin-status', (_req: Request, res: Response) => {
    const adminCount = (db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'admin'").get() as { count: number }).count;
    const envPasscodeConfigured = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    res.json({
      adminClaimed: adminCount > 0,
      envPasscodeConfigured,
    });
  });

  app.post('/api/auth/admin-claim', (req: Request, res: Response) => {
    const envPasscode = (process.env.ADMIN_PASSCODE ?? '').trim();
    if (envPasscode.length > 0) {
      res.status(403).json({ error: 'Staff admin access is configured via server ADMIN_PASSCODE.' });
      return;
    }

    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const fullName = String(req.body?.fullName ?? '').trim();
    const password = String(req.body?.password ?? '');

    if (!isValidVinSchoolEmail(email)) {
      res.status(400).json({ error: 'Admin account requires an official @vinschool.edu.vn staff email.' });
      return;
    }
    if (fullName.length < 2 || password.length < 8) {
      res.status(400).json({ error: 'Full name and password (8+ characters) are required.' });
      return;
    }

    const claimTx = db.transaction(() => {
      const existingAdmins = (db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'admin'").get() as { count: number }).count;
      if (existingAdmins > 0) {
        return { conflict: true as const };
      }

      const existingEmail = db.prepare('SELECT id FROM users WHERE email = ?').get(email) as { id: number } | undefined;
      if (existingEmail) {
        return { emailConflict: true as const };
      }

      const result = db
        .prepare(
          `INSERT INTO users (email, password_hash, full_name, campus, grade, role, is_verified, verification_status)
           VALUES (?, ?, ?, 'Times City', 'Staff Administration', 'admin', 1, 'verified')`
        )
        .run(email, hashPassword(password), fullName);

      const userId = Number(result.lastInsertRowid);
      db.prepare('INSERT INTO user_preferences (user_id) VALUES (?)').run(userId);
      return { userId };
    });

    const outcome = claimTx();
    if ('conflict' in outcome) {
      res.status(409).json({ error: 'A Staff Administrator has already been claimed. Please sign in.' });
      return;
    }
    if ('emailConflict' in outcome) {
      res.status(409).json({ error: 'This email is already registered as a student account. Use a dedicated staff email.' });
      return;
    }

    const adminUser = db
      .prepare(
        `SELECT id, email, full_name, campus, grade, avatar_url, role, is_verified, verification_status,
                penalty_level, suspended_until, suspension_reason, rating_avg, rating_count, created_at
         FROM users WHERE id = ?`
      )
      .get(outcome.userId) as AuthenticatedUser;

    const token = createSessionForUser(adminUser.id);
    const prefs = getUserPrefs(adminUser.id);
    res.status(201).json({ token, user: adminUser, preferences: prefs });
  });

  app.post('/api/auth/admin-login', (req: Request, res: Response) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const envPasscode = (process.env.ADMIN_PASSCODE ?? '').trim();

    if (envPasscode.length > 0 && timingSafeEqualString(password, envPasscode)) {
      let admin = db
        .prepare(
          `SELECT id, email, full_name, campus, grade, avatar_url, role, is_verified, verification_status,
                  penalty_level, suspended_until, suspension_reason, rating_avg, rating_count, created_at
           FROM users WHERE role = 'admin' ORDER BY id ASC LIMIT 1`
        )
        .get() as AuthenticatedUser | undefined;

      if (!admin) {
        const staffEmail = isValidVinSchoolEmail(email) ? email : 'admin.staff@vinschool.edu.vn';
        const resInsert = db
          .prepare(
            `INSERT INTO users (email, password_hash, full_name, campus, grade, role, is_verified, verification_status)
             VALUES (?, ?, 'VinSchool Staff Moderator', 'Times City', 'Staff Administration', 'admin', 1, 'verified')`
          )
          .run(staffEmail, hashPassword(envPasscode));
        const uid = Number(resInsert.lastInsertRowid);
        db.prepare('INSERT INTO user_preferences (user_id) VALUES (?)').run(uid);
        admin = db
          .prepare(
            `SELECT id, email, full_name, campus, grade, avatar_url, role, is_verified, verification_status,
                    penalty_level, suspended_until, suspension_reason, rating_avg, rating_count, created_at
             FROM users WHERE id = ?`
          )
          .get(uid) as AuthenticatedUser;
      }

      const token = createSessionForUser(admin.id);
      const prefs = getUserPrefs(admin.id);
      res.json({ token, user: admin, preferences: prefs });
      return;
    }

    const row = db
      .prepare(
        `SELECT id, email, password_hash, full_name, campus, grade, avatar_url, role, is_verified, verification_status,
                penalty_level, suspended_until, suspension_reason, rating_avg, rating_count, created_at
         FROM users WHERE email = ? AND role = 'admin'`
      )
      .get(email) as (AuthenticatedUser & { password_hash: string }) | undefined;

    if (!row || !verifyPassword(password, row.password_hash)) {
      res.status(401).json({ error: 'Invalid staff administrator credentials.' });
      return;
    }

    const { password_hash: _ph, ...adminUser } = row;
    const token = createSessionForUser(adminUser.id);
    const prefs = getUserPrefs(adminUser.id);
    res.json({ token, user: adminUser, preferences: prefs });
  });

  // ---------- ACCOUNT & UPLOAD ----------

  app.post('/api/upload', requireAuth, (req: AuthedRequest, res: Response) => {
    const dataUrl = String(req.body?.dataUrl ?? '');
    try {
      const url = saveValidatedBase64Image(dataUrl, UPLOADS_DIR);
      res.json({ url });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Image upload failed.' });
    }
  });

  app.patch('/api/account/profile', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const fullName = String(req.body?.full_name ?? user.full_name).trim();
    const campus = String(req.body?.campus ?? user.campus).trim();
    const grade = String(req.body?.grade ?? user.grade).trim();
    const rawAvatar = req.body?.avatar_url;
    const avatarUrl =
      typeof rawAvatar === 'string' && rawAvatar.length > 0 ? (sanitizeImageUrl(rawAvatar) ?? user.avatar_url) : user.avatar_url;

    if (fullName.length < 2 || fullName.length > 80) {
      res.status(400).json({ error: 'Full name must be between 2 and 80 characters.' });
      return;
    }

    const scan = scanContentForViolations([fullName, campus, grade]);
    if (scan.flagged) {
      res.status(400).json({ error: 'Profile update rejected by safety policy.' });
      return;
    }

    db.prepare('UPDATE users SET full_name = ?, campus = ?, grade = ?, avatar_url = ? WHERE id = ?').run(
      fullName,
      campus,
      grade,
      avatarUrl,
      user.id
    );

    const updated = db
      .prepare(
        `SELECT id, email, full_name, campus, grade, avatar_url, role, is_verified, verification_status,
                penalty_level, suspended_until, suspension_reason, rating_avg, rating_count, created_at
         FROM users WHERE id = ?`
      )
      .get(user.id);
    res.json({ user: updated });
  });

  app.patch('/api/account/preferences', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const current = getUserPrefs(user.id) as Record<string, unknown>;
    const notifyOrders = req.body?.notify_orders !== undefined ? (req.body.notify_orders ? 1 : 0) : Number(current.notify_orders);
    const notifyMessages =
      req.body?.notify_messages !== undefined ? (req.body.notify_messages ? 1 : 0) : Number(current.notify_messages);
    const notifySecurity =
      req.body?.notify_security !== undefined ? (req.body.notify_security ? 1 : 0) : Number(current.notify_security);
    const privacyShowGrade =
      req.body?.privacy_show_grade !== undefined ? (req.body.privacy_show_grade ? 1 : 0) : Number(current.privacy_show_grade);
    const privacyShowCampus =
      req.body?.privacy_show_campus !== undefined ? (req.body.privacy_show_campus ? 1 : 0) : Number(current.privacy_show_campus);
    const language = req.body?.language === 'vi' ? 'vi' : req.body?.language === 'en' ? 'en' : String(current.language);
    const darkMode = req.body?.dark_mode !== undefined ? (req.body.dark_mode ? 1 : 0) : Number(current.dark_mode);

    db.prepare(`
      UPDATE user_preferences
      SET notify_orders = ?, notify_messages = ?, notify_security = ?,
          privacy_show_grade = ?, privacy_show_campus = ?, language = ?, dark_mode = ?
      WHERE user_id = ?
    `).run(notifyOrders, notifyMessages, notifySecurity, privacyShowGrade, privacyShowCampus, language, darkMode, user.id);

    res.json({ preferences: getUserPrefs(user.id) });
  });

  app.post('/api/account/change-password', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const currentPassword = String(req.body?.currentPassword ?? '');
    const newPassword = String(req.body?.newPassword ?? '');

    if (newPassword.length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters long.' });
      return;
    }

    const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(user.id) as { password_hash: string };
    if (!verifyPassword(currentPassword, row.password_hash)) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }

    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(newPassword), user.id);
    res.json({ ok: true, message: 'Password updated successfully.' });
  });

  // ---------- CATEGORIES & PRODUCTS ----------

  app.get('/api/categories', (req: Request, res: Response) => {
    const includeInactive = req.query.all === '1';
    const rows = includeInactive
      ? db.prepare('SELECT * FROM categories ORDER BY sort_order ASC, id ASC').all()
      : db.prepare('SELECT * FROM categories WHERE is_active = 1 ORDER BY sort_order ASC, id ASC').all();
    res.json({ categories: rows });
  });

  app.get('/api/products', optionalAuth, (req: AuthedRequest, res: Response) => {
    const q = String(req.query.q ?? '').trim().toLowerCase();
    const categorySlug = String(req.query.category ?? '').trim();
    const condition = String(req.query.condition ?? '').trim();
    const campus = String(req.query.campus ?? '').trim();
    const sort = String(req.query.sort ?? 'newest').trim();
    const tradeableOnly = req.query.tradeable === '1';
    const sellerIdParam = req.query.sellerId ? Number(req.query.sellerId) : null;
    const includeInactive = req.query.includeInactive === '1' && req.user && (req.user.id === sellerIdParam || req.user.role === 'admin');

    const whereClauses: string[] = [];
    const params: Array<string | number> = [];

    if (!includeInactive) {
      whereClauses.push("p.status = 'active' AND p.quantity > 0");
      whereClauses.push("u.penalty_level NOT IN ('temp_suspended', 'long_suspended', 'banned')");
    }
    if (tradeableOnly) {
      whereClauses.push('p.allow_trade = 1');
    }
    if (sellerIdParam) {
      whereClauses.push('p.seller_id = ?');
      params.push(sellerIdParam);
    }
    if (categorySlug && categorySlug !== 'all') {
      whereClauses.push('c.slug = ?');
      params.push(categorySlug);
    }
    if (condition && condition !== 'all') {
      whereClauses.push('p.condition = ?');
      params.push(condition);
    }
    if (campus && campus !== 'all') {
      whereClauses.push('p.campus = ?');
      params.push(campus);
    }
    if (q) {
      whereClauses.push('(LOWER(p.title) LIKE ? OR LOWER(p.description) LIKE ? OR LOWER(u.full_name) LIKE ?)');
      const like = `%${q}%`;
      params.push(like, like, like);
    }

    let orderBy = 'p.created_at DESC, p.id DESC';
    if (sort === 'popular') orderBy = 'p.views DESC, p.created_at DESC';
    else if (sort === 'price_asc') orderBy = '(p.price * (100 - p.discount_percent) / 100) ASC';
    else if (sort === 'price_desc') orderBy = '(p.price * (100 - p.discount_percent) / 100) DESC';

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const rows = db
      .prepare(
        `SELECT p.*, c.name as category_name, c.slug as category_slug,
                u.full_name as seller_name, u.campus as seller_campus, u.grade as seller_grade,
                u.is_verified as seller_verified, u.rating_avg as seller_rating, u.rating_count as seller_rating_count,
                COALESCE(up.privacy_show_grade, 1) as show_grade,
                COALESCE(up.privacy_show_campus, 1) as show_campus
         FROM products p
         JOIN categories c ON p.category_id = c.id
         JOIN users u ON p.seller_id = u.id
         LEFT JOIN user_preferences up ON up.user_id = u.id
         ${whereSql}
         ORDER BY ${orderBy}`
      )
      .all(...params) as Array<Record<string, unknown>>;

    const products = rows.map((row) => {
      const isOwnerOrAdmin = req.user && (req.user.id === row.seller_id || req.user.role === 'admin');
      return {
        ...row,
        original_cost: isOwnerOrAdmin ? row.original_cost : null,
        seller_grade: row.show_grade ? row.seller_grade : 'Student',
        seller_campus: row.show_campus ? row.seller_campus : row.campus,
        images: safeParseImages(String(row.images ?? '[]')),
      };
    });

    res.json({ products });
  });

  app.get('/api/products/:id', optionalAuth, (req: AuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid product ID.' });
      return;
    }

    const row = db
      .prepare(
        `SELECT p.*, c.name as category_name, c.slug as category_slug,
                u.full_name as seller_name, u.campus as seller_campus, u.grade as seller_grade,
                u.is_verified as seller_verified, u.rating_avg as seller_rating, u.rating_count as seller_rating_count,
                COALESCE(up.privacy_show_grade, 1) as show_grade,
                COALESCE(up.privacy_show_campus, 1) as show_campus
         FROM products p
         JOIN categories c ON p.category_id = c.id
         JOIN users u ON p.seller_id = u.id
         LEFT JOIN user_preferences up ON up.user_id = u.id
         WHERE p.id = ?`
      )
      .get(id) as Record<string, unknown> | undefined;

    if (!row) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const reviews = db
      .prepare(
        `SELECT r.id, r.rating, r.punctuality_rating, r.accuracy_rating, r.comment, r.created_at,
                r.trade_id, u.full_name as reviewer_name, u.grade as reviewer_grade
         FROM seller_reviews r
         JOIN users u ON r.reviewer_id = u.id
         WHERE r.seller_id = ?
         ORDER BY r.id DESC LIMIT 8`
      )
      .all(Number(row.seller_id));

    const ratingBreakdown = db
      .prepare(
        `SELECT COALESCE(AVG(punctuality_rating), 5.0) as punctuality_avg,
                COALESCE(AVG(accuracy_rating), 5.0) as accuracy_avg
         FROM seller_reviews WHERE seller_id = ?`
      )
      .get(Number(row.seller_id)) as { punctuality_avg: number; accuracy_avg: number };

    const isOwnerOrAdmin = req.user && (req.user.id === row.seller_id || req.user.role === 'admin');
    res.json({
      product: {
        ...row,
        original_cost: isOwnerOrAdmin ? row.original_cost : null,
        seller_grade: row.show_grade ? row.seller_grade : 'Student',
        seller_campus: row.show_campus ? row.seller_campus : row.campus,
        images: safeParseImages(String(row.images ?? '[]')),
        punctuality_avg: Math.round((ratingBreakdown?.punctuality_avg ?? 5) * 10) / 10,
        accuracy_avg: Math.round((ratingBreakdown?.accuracy_avg ?? 5) * 10) / 10,
      },
      reviews,
    });
  });

  app.post('/api/products/:id/view', (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid product ID.' });
      return;
    }
    db.prepare('UPDATE products SET views = views + 1 WHERE id = ?').run(id);
    const updated = db.prepare('SELECT views FROM products WHERE id = ?').get(id) as { views: number } | undefined;
    res.json({ views: updated?.views ?? 0 });
  });

  app.post('/api/products', requireAuth, requireActiveVerifiedStudent, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    if (user.penalty_level === 'listing_restricted') {
      res.status(403).json({
        error: `Listing creation is temporarily restricted on your account (${user.suspension_reason || 'Safety review'}).`,
      });
      return;
    }

    const title = String(req.body?.title ?? '').trim();
    const description = String(req.body?.description ?? '').trim();
    const categoryId = Number(req.body?.category_id);
    const condition = String(req.body?.condition ?? 'Like New');
    const price = Math.round(Number(req.body?.price));
    const discountPercent = Math.max(0, Math.min(90, Math.round(Number(req.body?.discount_percent ?? 0))));
    const originalCostRaw = req.body?.original_cost;
    const originalCost = originalCostRaw !== undefined && originalCostRaw !== null && originalCostRaw !== '' ? Math.round(Number(originalCostRaw)) : null;
    const quantity = Math.round(Number(req.body?.quantity ?? 1));
    const deliveryMethod = String(req.body?.delivery_method ?? 'Campus Pickup');
    const campus = String(req.body?.campus ?? user.campus).trim();
    const allowTrade = req.body?.allow_trade !== undefined ? (req.body.allow_trade ? 1 : 0) : 1;
    const tradePreferences = String(req.body?.trade_preferences ?? '').trim().slice(0, 240);
    const rawImages: unknown[] = Array.isArray(req.body?.images) ? req.body.images : [];
    const images = rawImages.map((u) => (typeof u === 'string' ? sanitizeImageUrl(u) : null)).filter((u): u is string => u !== null);

    if (title.length < 3 || title.length > 120) {
      res.status(400).json({ error: 'Product name must be between 3 and 120 characters.' });
      return;
    }
    if (description.length < 10 || description.length > 2000) {
      res.status(400).json({ error: 'Description must be between 10 and 2000 characters.' });
      return;
    }
    if (!Number.isInteger(price) || price < 5000 || price > 50000000) {
      res.status(400).json({ error: 'Price must be between 5,000 ₫ and 50,000,000 ₫.' });
      return;
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 500) {
      res.status(400).json({ error: 'Quantity must be between 1 and 500.' });
      return;
    }

    const scan = scanContentForViolations([title, description, tradePreferences]);
    if (scan.flagged) {
      const nextPenalty = applyAutomatedPenalty(user.id, scan.reason, scan.severity === 'critical' ? 'critical' : 'high');
      db.prepare(
        `INSERT INTO reports (reporter_id, target_type, target_id, reason, details, severity, status)
         VALUES (?, 'user', ?, ?, ?, ?, 'open')`
      ).run(user.id, user.id, scan.reason, `Blocked listing attempt: "${title}"`, scan.severity);

      res.status(403).json({
        error: `Listing blocked by VinSchool Safety Moderation: ${scan.reason}. Account status updated to ${nextPenalty.replace('_', ' ')}.`,
        moderationBlocked: true,
        penalty_level: nextPenalty,
      });
      return;
    }

    const catExists = db.prepare('SELECT id FROM categories WHERE id = ? AND is_active = 1').get(categoryId);
    if (!catExists) {
      res.status(400).json({ error: 'Please select a valid active marketplace category.' });
      return;
    }

    const result = db
      .prepare(
        `INSERT INTO products (seller_id, title, description, category_id, condition, price, discount_percent, original_cost, quantity, delivery_method, campus, images, allow_trade, trade_preferences, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`
      )
      .run(
        user.id,
        title,
        description,
        categoryId,
        condition,
        price,
        discountPercent,
        originalCost,
        quantity,
        deliveryMethod,
        campus,
        JSON.stringify(images),
        allowTrade,
        tradePreferences
      );

    const created = db.prepare('SELECT * FROM products WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ product: created });
  });

  app.patch('/api/products/:id', requireAuth, requireActiveVerifiedStudent, (req: AuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    const user = req.user!;
    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Listing not found.' });
      return;
    }
    if (existing.seller_id !== user.id && user.role !== 'admin') {
      res.status(403).json({ error: 'You can only edit your own listings.' });
      return;
    }

    const title = req.body?.title !== undefined ? String(req.body.title).trim() : String(existing.title);
    const description = req.body?.description !== undefined ? String(req.body.description).trim() : String(existing.description);
    const price = req.body?.price !== undefined ? Math.round(Number(req.body.price)) : Number(existing.price);
    const discountPercent =
      req.body?.discount_percent !== undefined
        ? Math.max(0, Math.min(90, Math.round(Number(req.body.discount_percent))))
        : Number(existing.discount_percent);
    const originalCost =
      req.body?.original_cost !== undefined
        ? req.body.original_cost === null || req.body.original_cost === ''
          ? null
          : Math.round(Number(req.body.original_cost))
        : (existing.original_cost as number | null);
    const quantity = req.body?.quantity !== undefined ? Math.round(Number(req.body.quantity)) : Number(existing.quantity);
    const condition = req.body?.condition !== undefined ? String(req.body.condition) : String(existing.condition);
    const deliveryMethod = req.body?.delivery_method !== undefined ? String(req.body.delivery_method) : String(existing.delivery_method);
    const categoryId = req.body?.category_id !== undefined ? Number(req.body.category_id) : Number(existing.category_id);
    const allowTrade =
      req.body?.allow_trade !== undefined ? (req.body.allow_trade ? 1 : 0) : Number(existing.allow_trade ?? 1);
    const tradePreferences =
      req.body?.trade_preferences !== undefined
        ? String(req.body.trade_preferences).trim().slice(0, 240)
        : String(existing.trade_preferences ?? '');
    let status = req.body?.status !== undefined ? String(req.body.status) : String(existing.status);

    if (quantity === 0 && status === 'active') status = 'sold';

    const scan = scanContentForViolations([title, description, tradePreferences]);
    if (scan.flagged) {
      applyAutomatedPenalty(user.id, scan.reason, scan.severity === 'critical' ? 'critical' : 'high');
      res.status(403).json({ error: `Update blocked by VinSchool Safety Moderation: ${scan.reason}` });
      return;
    }

    let imagesJson = String(existing.images);
    if (Array.isArray(req.body?.images)) {
      const sanitized = (req.body.images as unknown[])
        .map((u) => (typeof u === 'string' ? sanitizeImageUrl(u) : null))
        .filter((u): u is string => u !== null);
      imagesJson = JSON.stringify(sanitized);
    }

    db.prepare(`
      UPDATE products
      SET title = ?, description = ?, category_id = ?, condition = ?, price = ?, discount_percent = ?,
          original_cost = ?, quantity = ?, delivery_method = ?, images = ?, allow_trade = ?, trade_preferences = ?, status = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(title, description, categoryId, condition, price, discountPercent, originalCost, quantity, deliveryMethod, imagesJson, allowTrade, tradePreferences, status, id);

    const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    res.json({ product: updated });
  });

  app.delete('/api/products/:id', requireAuth, (req: AuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    const user = req.user!;
    const existing = db.prepare('SELECT seller_id FROM products WHERE id = ?').get(id) as { seller_id: number } | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Listing not found.' });
      return;
    }
    if (existing.seller_id !== user.id && user.role !== 'admin') {
      res.status(403).json({ error: 'You do not have permission to delete this listing.' });
      return;
    }

    const hasOrders = (db.prepare('SELECT COUNT(*) as count FROM orders WHERE product_id = ?').get(id) as { count: number }).count > 0;
    if (hasOrders) {
      db.prepare("UPDATE products SET status = 'removed', updated_at = datetime('now') WHERE id = ?").run(id);
    } else {
      db.prepare('DELETE FROM products WHERE id = ?').run(id);
    }
    res.json({ ok: true });
  });

  // ---------- ORDERS & FINANCIAL TRANSACTIONS ----------

  app.get('/api/orders', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const statusFilter = String(req.query.status ?? 'all');
    const roleFilter = String(req.query.role ?? 'all');

    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (roleFilter === 'buying') {
      conditions.push('o.buyer_id = ?');
      params.push(user.id);
    } else if (roleFilter === 'selling') {
      conditions.push('o.seller_id = ?');
      params.push(user.id);
    } else {
      conditions.push('(o.buyer_id = ? OR o.seller_id = ?)');
      params.push(user.id, user.id);
    }

    if (statusFilter !== 'all') {
      conditions.push('o.status = ?');
      params.push(statusFilter);
    }

    const orders = db
      .prepare(
        `SELECT o.*, p.title as product_title, p.images as product_images, p.condition as product_condition,
                b.full_name as buyer_name, b.email as buyer_email, b.campus as buyer_campus, b.grade as buyer_grade,
                s.full_name as seller_name, s.email as seller_email, s.campus as seller_campus, s.grade as seller_grade,
                (SELECT rating FROM seller_reviews sr WHERE sr.order_id = o.id) as review_rating
         FROM orders o
         JOIN products p ON o.product_id = p.id
         JOIN users b ON o.buyer_id = b.id
         JOIN users s ON o.seller_id = s.id
         WHERE ${conditions.join(' AND ')}
         ORDER BY o.id DESC`
      )
      .all(...params) as Array<Record<string, unknown>>;

    res.json({
      orders: orders.map((o) => ({
        ...o,
        product_images: safeParseImages(String(o.product_images ?? '[]')),
      })),
    });
  });

  app.post('/api/orders', requireAuth, requireActiveVerifiedStudent, (req: AuthedRequest, res: Response) => {
    const buyer = req.user!;
    const productId = Number(req.body?.productId);
    const quantity = Math.round(Number(req.body?.quantity ?? 1));
    const deliveryMethod = String(req.body?.deliveryMethod ?? 'Campus Pickup');
    const meetupLocation = String(req.body?.meetupLocation ?? 'School Main Gate').trim().slice(0, 120);
    const pickupNote = String(req.body?.pickupNote ?? '').trim().slice(0, 240);

    if (!Number.isInteger(productId) || productId <= 0 || !Number.isInteger(quantity) || quantity < 1) {
      res.status(400).json({ error: 'Invalid product or quantity.' });
      return;
    }

    const scan = scanContentForViolations([pickupNote, meetupLocation]);
    if (scan.flagged) {
      res.status(400).json({ error: 'Order note blocked by safety filter.' });
      return;
    }

    const placeOrderTx = db.transaction(() => {
      const product = db.prepare('SELECT * FROM products WHERE id = ?').get(productId) as
        | {
            id: number;
            seller_id: number;
            title: string;
            price: number;
            discount_percent: number;
            quantity: number;
            status: string;
          }
        | undefined;

      if (!product || product.status !== 'active') {
        return { error: 'This product is no longer available.', status: 400 };
      }
      if (product.seller_id === buyer.id) {
        return { error: 'You cannot purchase your own listing.', status: 400 };
      }
      if (product.quantity < quantity) {
        return { error: `Only ${product.quantity} unit(s) available right now.`, status: 400 };
      }

      const unitPrice = Math.round(product.price * (1 - product.discount_percent / 100));
      const totalPrice = unitPrice * quantity;
      // Direct face-to-face physical paper cash handoff outside: zero online payment fee
      const platformFee = 0;
      const remainingQty = product.quantity - quantity;
      const nextStatus = remainingQty === 0 ? 'sold' : 'active';

      db.prepare("UPDATE products SET quantity = ?, status = ?, updated_at = datetime('now') WHERE id = ?").run(
        remainingQty,
        nextStatus,
        product.id
      );

      const orderNumber = `VS-2026-${1000 + Math.floor(Math.random() * 8999)}`;
      const insertResult = db
        .prepare(
          `INSERT INTO orders (order_number, product_id, buyer_id, seller_id, quantity, unit_price, total_price, platform_fee, delivery_method, meetup_location, payment_method, pickup_note, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Physical Cash (Face-to-Face)', ?, 'pending')`
        )
        .run(orderNumber, product.id, buyer.id, product.seller_id, quantity, unitPrice, totalPrice, platformFee, deliveryMethod, meetupLocation, pickupNote);

      const created = db.prepare('SELECT * FROM orders WHERE id = ?').get(insertResult.lastInsertRowid);
      return { order: created };
    });

    const outcome = placeOrderTx();
    if ('error' in outcome && outcome.error) {
      res.status(outcome.status ?? 400).json({ error: outcome.error });
      return;
    }
    res.status(201).json({ order: outcome.order });
  });

  app.patch('/api/orders/:id/status', requireAuth, (req: AuthedRequest, res: Response) => {
    const orderId = Number(req.params.id);
    const nextStatus = String(req.body?.status ?? '');
    const user = req.user!;

    if (!['confirmed', 'completed', 'cancelled'].includes(nextStatus)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }

    const updateTx = db.transaction(() => {
      const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as
        | {
            id: number;
            order_number: string;
            product_id: number;
            buyer_id: number;
            seller_id: number;
            quantity: number;
            total_price: number;
            platform_fee: number;
            status: string;
          }
        | undefined;

      if (!order) return { error: 'Order not found.', code: 404 };
      if (order.buyer_id !== user.id && order.seller_id !== user.id && user.role !== 'admin') {
        return { error: 'Not authorized to update this order.', code: 403 };
      }
      if (order.status === 'completed' || order.status === 'cancelled') {
        return { error: `Order is already ${order.status}.`, code: 400 };
      }

      if (nextStatus === 'confirmed' && order.seller_id !== user.id && user.role !== 'admin') {
        return { error: 'Only the seller can confirm a pending order.', code: 403 };
      }

      if (nextStatus === 'cancelled') {
        // Restore stock atomically
        const prod = db.prepare('SELECT quantity, status FROM products WHERE id = ?').get(order.product_id) as
          | { quantity: number; status: string }
          | undefined;
        if (prod) {
          const restoredQty = prod.quantity + order.quantity;
          const restoredStatus = prod.status === 'sold' ? 'active' : prod.status;
          db.prepare("UPDATE products SET quantity = ?, status = ?, updated_at = datetime('now') WHERE id = ?").run(
            restoredQty,
            restoredStatus,
            order.product_id
          );
        }
      }

      if (nextStatus === 'completed') {
        const prod = db.prepare('SELECT title, original_cost FROM products WHERE id = ?').get(order.product_id) as
          | { title: string; original_cost: number | null }
          | undefined;
        const unitCost = prod?.original_cost ?? 0;
        const totalCost = unitCost * order.quantity;
        const netProfit = order.total_price - totalCost - order.platform_fee;

        const existingTx = db.prepare('SELECT id FROM transactions WHERE order_id = ?').get(order.id);
        if (!existingTx) {
          db.prepare(
            `INSERT INTO transactions (order_id, user_id, type, gross_amount, item_cost, fee_amount, net_profit, description)
             VALUES (?, ?, 'sale', ?, ?, ?, ?, ?)`
          ).run(
            order.id,
            order.seller_id,
            order.total_price,
            totalCost,
            order.platform_fee,
            netProfit,
            `Sold ${order.quantity} × ${prod?.title ?? 'Item'} (${order.order_number})`
          );

          db.prepare(
            `INSERT INTO transactions (order_id, user_id, type, gross_amount, item_cost, fee_amount, net_profit, description)
             VALUES (?, ?, 'purchase', ?, 0, 0, ?, ?)`
          ).run(
            order.id,
            order.buyer_id,
            order.total_price,
            -order.total_price,
            `Purchased ${order.quantity} × ${prod?.title ?? 'Item'} (${order.order_number})`
          );
        }
      }

      db.prepare("UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?").run(nextStatus, order.id);
      return { order: db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id) };
    });

    const outcome = updateTx();
    if ('error' in outcome && outcome.error) {
      res.status(outcome.code ?? 400).json({ error: outcome.error });
      return;
    }
    res.json({ order: outcome.order });
  });

  app.post('/api/orders/:id/review', requireAuth, (req: AuthedRequest, res: Response) => {
    const orderId = Number(req.params.id);
    const rating = Math.round(Number(req.body?.rating));
    const punctualityRating = Math.min(5, Math.max(1, Math.round(Number(req.body?.punctualityRating ?? rating))));
    const accuracyRating = Math.min(5, Math.max(1, Math.round(Number(req.body?.accuracyRating ?? rating))));
    const comment = String(req.body?.comment ?? '').trim().slice(0, 400);
    const user = req.user!;

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Rating must be between 1 and 5 stars.' });
      return;
    }

    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as
      | { id: number; buyer_id: number; seller_id: number; status: string }
      | undefined;

    if (!order || order.buyer_id !== user.id || order.status !== 'completed') {
      res.status(400).json({ error: 'Only completed purchases can be reviewed.' });
      return;
    }

    const existing = db.prepare('SELECT id FROM seller_reviews WHERE order_id = ?').get(orderId);
    if (existing) {
      res.status(409).json({ error: 'You have already reviewed this order.' });
      return;
    }

    db.prepare(
      'INSERT INTO seller_reviews (order_id, reviewer_id, seller_id, rating, punctuality_rating, accuracy_rating, comment) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(orderId, user.id, order.seller_id, rating, punctualityRating, accuracyRating, comment);

    const stats = db
      .prepare('SELECT AVG(rating) as avg_rating, COUNT(*) as total FROM seller_reviews WHERE seller_id = ?')
      .get(order.seller_id) as { avg_rating: number; total: number };
    db.prepare('UPDATE users SET rating_avg = ?, rating_count = ? WHERE id = ?').run(
      Math.round(stats.avg_rating * 10) / 10,
      stats.total,
      order.seller_id
    );

    res.status(201).json({ ok: true });
  });

  // ---------- STUDENT ITEM TRADING (BARTER + CASH MEETUP) ----------

  app.get('/api/trades', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const rows = db
      .prepare(
        `SELECT tp.*,
                tp_target.title as target_product_title, tp_target.images as target_product_images,
                tp_target.price as target_product_price, tp_target.discount_percent as target_product_discount,
                tp_target.condition as target_product_condition,
                tp_offer.images as offered_product_images, tp_offer.price as offered_product_price,
                p.full_name as proposer_name, p.campus as proposer_campus, p.grade as proposer_grade, p.rating_avg as proposer_rating,
                r.full_name as recipient_name, r.campus as recipient_campus, r.grade as recipient_grade, r.rating_avg as recipient_rating,
                (SELECT rating FROM seller_reviews sr WHERE sr.trade_id = tp.id AND sr.reviewer_id = ?) as my_review_rating
         FROM trade_proposals tp
         JOIN products tp_target ON tp.target_product_id = tp_target.id
         LEFT JOIN products tp_offer ON tp.offered_product_id = tp_offer.id
         JOIN users p ON tp.proposer_id = p.id
         JOIN users r ON tp.recipient_id = r.id
         WHERE tp.proposer_id = ? OR tp.recipient_id = ?
         ORDER BY tp.id DESC`
      )
      .all(user.id, user.id, user.id) as Array<Record<string, unknown>>;

    res.json({
      trades: rows.map((t) => ({
        ...t,
        target_product_images: safeParseImages(String(t.target_product_images ?? '[]')),
        offered_product_images: safeParseImages(String(t.offered_product_images ?? '[]')),
      })),
    });
  });

  app.post('/api/trades', requireAuth, requireActiveVerifiedStudent, (req: AuthedRequest, res: Response) => {
    const proposer = req.user!;
    const targetProductId = Number(req.body?.targetProductId);
    const offeredProductIdRaw = req.body?.offeredProductId;
    const offeredProductId = offeredProductIdRaw ? Number(offeredProductIdRaw) : null;
    const offeredItemTitleInput = String(req.body?.offeredItemTitle ?? '').trim().slice(0, 120);
    const offeredItemCondition = String(req.body?.offeredItemCondition ?? 'Good').trim();
    const offeredItemNote = String(req.body?.offeredItemNote ?? '').trim().slice(0, 300);
    const cashAdjustment = Math.round(Number(req.body?.cashAdjustment ?? 0));
    const meetupLocation = String(req.body?.meetupLocation ?? 'School Main Gate').trim().slice(0, 120);
    const meetupNote = String(req.body?.meetupNote ?? '').trim().slice(0, 240);

    if (!Number.isInteger(targetProductId) || targetProductId <= 0) {
      res.status(400).json({ error: 'Invalid target product.' });
      return;
    }
    if (!Number.isFinite(cashAdjustment) || Math.abs(cashAdjustment) > 20000000) {
      res.status(400).json({ error: 'Cash adjustment must be within ±20,000,000 ₫.' });
      return;
    }

    const scan = scanContentForViolations([offeredItemTitleInput, offeredItemNote, meetupLocation, meetupNote]);
    if (scan.flagged) {
      res.status(400).json({ error: 'Trade proposal blocked by safety filter.' });
      return;
    }

    const target = db
      .prepare('SELECT id, seller_id, title, status, quantity, allow_trade FROM products WHERE id = ?')
      .get(targetProductId) as
      | { id: number; seller_id: number; title: string; status: string; quantity: number; allow_trade: number }
      | undefined;

    if (!target || target.status !== 'active' || target.quantity < 1) {
      res.status(400).json({ error: 'Target item is no longer available.' });
      return;
    }
    if (target.seller_id === proposer.id) {
      res.status(400).json({ error: 'You cannot trade with your own listing.' });
      return;
    }
    if (!target.allow_trade) {
      res.status(400).json({ error: 'This seller is accepting cash meetups only for this item.' });
      return;
    }

    let finalOfferedTitle = offeredItemTitleInput;
    let finalOfferedCondition = offeredItemCondition;

    if (offeredProductId) {
      const offered = db
        .prepare('SELECT id, seller_id, title, condition, status, quantity FROM products WHERE id = ?')
        .get(offeredProductId) as
        | { id: number; seller_id: number; title: string; condition: string; status: string; quantity: number }
        | undefined;
      if (!offered || offered.seller_id !== proposer.id || offered.status !== 'active' || offered.quantity < 1) {
        res.status(400).json({ error: 'Please select one of your active listings to offer.' });
        return;
      }
      finalOfferedTitle = offered.title;
      finalOfferedCondition = offered.condition;
    } else if (finalOfferedTitle.length < 3) {
      res.status(400).json({ error: 'Please enter the item name you want to trade (at least 3 characters).' });
      return;
    }

    const tradeNumber = `TR-2026-${1000 + Math.floor(Math.random() * 8999)}`;
    const insert = db
      .prepare(
        `INSERT INTO trade_proposals (trade_number, proposer_id, recipient_id, target_product_id, offered_product_id, offered_item_title, offered_item_condition, offered_item_note, cash_adjustment, meetup_location, meetup_note, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`
      )
      .run(
        tradeNumber,
        proposer.id,
        target.seller_id,
        target.id,
        offeredProductId,
        finalOfferedTitle,
        finalOfferedCondition,
        offeredItemNote,
        cashAdjustment,
        meetupLocation,
        meetupNote
      );

    const created = db.prepare('SELECT * FROM trade_proposals WHERE id = ?').get(insert.lastInsertRowid);
    res.status(201).json({ trade: created });
  });

  app.patch('/api/trades/:id/status', requireAuth, (req: AuthedRequest, res: Response) => {
    const tradeId = Number(req.params.id);
    const nextStatus = String(req.body?.status ?? '');
    const user = req.user!;

    if (!['accepted', 'declined', 'completed', 'cancelled'].includes(nextStatus)) {
      res.status(400).json({ error: 'Invalid trade status.' });
      return;
    }

    const tradeTx = db.transaction(() => {
      const trade = db.prepare('SELECT * FROM trade_proposals WHERE id = ?').get(tradeId) as
        | {
            id: number;
            proposer_id: number;
            recipient_id: number;
            target_product_id: number;
            offered_product_id: number | null;
            status: string;
          }
        | undefined;

      if (!trade) return { error: 'Trade proposal not found.', code: 404 };
      if (trade.proposer_id !== user.id && trade.recipient_id !== user.id && user.role !== 'admin') {
        return { error: 'Not authorized to update this trade.', code: 403 };
      }
      if (['completed', 'declined', 'cancelled'].includes(trade.status)) {
        return { error: `Trade is already ${trade.status}.`, code: 400 };
      }
      if ((nextStatus === 'accepted' || nextStatus === 'declined') && trade.recipient_id !== user.id && user.role !== 'admin') {
        return { error: 'Only the listing owner can accept or decline a trade offer.', code: 403 };
      }
      if (nextStatus === 'completed' && trade.status !== 'accepted') {
        return { error: 'Trade must be accepted before marking as completed.', code: 400 };
      }

      if (nextStatus === 'completed') {
        const target = db.prepare('SELECT id, quantity, status FROM products WHERE id = ?').get(trade.target_product_id) as
          | { id: number; quantity: number; status: string }
          | undefined;
        if (target && target.quantity > 0) {
          const nextQty = target.quantity - 1;
          db.prepare("UPDATE products SET quantity = ?, status = ?, updated_at = datetime('now') WHERE id = ?").run(
            nextQty,
            nextQty === 0 ? 'sold' : target.status,
            target.id
          );
        }
        if (trade.offered_product_id) {
          const offered = db.prepare('SELECT id, quantity, status FROM products WHERE id = ?').get(trade.offered_product_id) as
            | { id: number; quantity: number; status: string }
            | undefined;
          if (offered && offered.quantity > 0) {
            const nextOfferedQty = offered.quantity - 1;
            db.prepare("UPDATE products SET quantity = ?, status = ?, updated_at = datetime('now') WHERE id = ?").run(
              nextOfferedQty,
              nextOfferedQty === 0 ? 'sold' : offered.status,
              offered.id
            );
          }
        }
      }

      db.prepare("UPDATE trade_proposals SET status = ?, updated_at = datetime('now') WHERE id = ?").run(nextStatus, trade.id);
      return { trade: db.prepare('SELECT * FROM trade_proposals WHERE id = ?').get(trade.id) };
    });

    const outcome = tradeTx();
    if ('error' in outcome && outcome.error) {
      res.status(outcome.code ?? 400).json({ error: outcome.error });
      return;
    }
    res.json({ trade: outcome.trade });
  });

  app.post('/api/trades/:id/review', requireAuth, (req: AuthedRequest, res: Response) => {
    const tradeId = Number(req.params.id);
    const rating = Math.round(Number(req.body?.rating));
    const punctualityRating = Math.min(5, Math.max(1, Math.round(Number(req.body?.punctualityRating ?? rating))));
    const accuracyRating = Math.min(5, Math.max(1, Math.round(Number(req.body?.accuracyRating ?? rating))));
    const comment = String(req.body?.comment ?? '').trim().slice(0, 400);
    const user = req.user!;

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Rating must be between 1 and 5 stars.' });
      return;
    }

    const trade = db.prepare('SELECT * FROM trade_proposals WHERE id = ?').get(tradeId) as
      | { id: number; proposer_id: number; recipient_id: number; status: string }
      | undefined;

    if (!trade || (trade.proposer_id !== user.id && trade.recipient_id !== user.id) || trade.status !== 'completed') {
      res.status(400).json({ error: 'Only completed trades can be reviewed.' });
      return;
    }

    const partnerId = trade.proposer_id === user.id ? trade.recipient_id : trade.proposer_id;
    const existing = db
      .prepare('SELECT id FROM seller_reviews WHERE trade_id = ? AND reviewer_id = ?')
      .get(tradeId, user.id);
    if (existing) {
      res.status(409).json({ error: 'You have already rated this trade partner.' });
      return;
    }

    db.prepare(
      'INSERT INTO seller_reviews (trade_id, reviewer_id, seller_id, rating, punctuality_rating, accuracy_rating, comment) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(tradeId, user.id, partnerId, rating, punctualityRating, accuracyRating, comment);

    const stats = db
      .prepare('SELECT AVG(rating) as avg_rating, COUNT(*) as total FROM seller_reviews WHERE seller_id = ?')
      .get(partnerId) as { avg_rating: number; total: number };
    db.prepare('UPDATE users SET rating_avg = ?, rating_count = ? WHERE id = ?').run(
      Math.round(stats.avg_rating * 10) / 10,
      stats.total,
      partnerId
    );

    res.status(201).json({ ok: true });
  });

  app.get('/api/account/reviews', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const reviews = db
      .prepare(
        `SELECT r.id, r.rating, r.punctuality_rating, r.accuracy_rating, r.comment, r.created_at,
                r.trade_id, r.order_id, u.full_name as reviewer_name, u.grade as reviewer_grade
         FROM seller_reviews r
         JOIN users u ON r.reviewer_id = u.id
         WHERE r.seller_id = ?
         ORDER BY r.id DESC LIMIT 20`
      )
      .all(user.id);

    const breakdown = db
      .prepare(
        `SELECT COALESCE(AVG(punctuality_rating), 5.0) as punctuality_avg,
                COALESCE(AVG(accuracy_rating), 5.0) as accuracy_avg
         FROM seller_reviews WHERE seller_id = ?`
      )
      .get(user.id) as { punctuality_avg: number; accuracy_avg: number };

    res.json({
      rating_avg: user.rating_avg,
      rating_count: user.rating_count,
      punctuality_avg: Math.round((breakdown?.punctuality_avg ?? 5) * 10) / 10,
      accuracy_avg: Math.round((breakdown?.accuracy_avg ?? 5) * 10) / 10,
      reviews,
    });
  });

  // ---------- STUDENT FINANCIAL DASHBOARD ----------

  app.get('/api/dashboard/summary', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const transactions = db
      .prepare(
        `SELECT t.*, o.order_number, o.status as order_status
         FROM transactions t
         JOIN orders o ON t.order_id = o.id
         WHERE t.user_id = ?
         ORDER BY t.created_at DESC, t.id DESC`
      )
      .all(user.id) as Array<{
      id: number;
      order_id: number;
      order_number: string;
      type: 'sale' | 'purchase';
      gross_amount: number;
      item_cost: number;
      fee_amount: number;
      net_profit: number;
      description: string;
      created_at: string;
    }>;

    let totalSalesCount = 0;
    let totalPurchasesCount = 0;
    let totalRevenue = 0;
    let totalSpending = 0;
    let estimatedProfit = 0;
    let estimatedLoss = 0;

    for (const tx of transactions) {
      if (tx.type === 'sale') {
        totalSalesCount += 1;
        totalRevenue += tx.gross_amount;
        if (tx.net_profit >= 0) {
          estimatedProfit += tx.net_profit;
        } else {
          estimatedLoss += Math.abs(tx.net_profit);
        }
      } else {
        totalPurchasesCount += 1;
        totalSpending += tx.gross_amount;
      }
    }

    const completedOrders = (
      db
        .prepare("SELECT COUNT(*) as count FROM orders WHERE (buyer_id = ? OR seller_id = ?) AND status = 'completed'")
        .get(user.id, user.id) as { count: number }
    ).count;

    const activeListings = (
      db.prepare("SELECT COUNT(*) as count FROM products WHERE seller_id = ? AND status = 'active' AND quantity > 0").get(user.id) as {
        count: number;
      }
    ).count;

    const pendingOrders = (
      db
        .prepare("SELECT COUNT(*) as count FROM orders WHERE (buyer_id = ? OR seller_id = ?) AND status IN ('pending', 'confirmed')")
        .get(user.id, user.id) as { count: number }
    ).count;

    // Build daily chart series across the last 7 days
    const dailyMap = new Map<string, { label: string; revenue: number; spending: number; profit: number }>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      dailyMap.set(key, { label, revenue: 0, spending: 0, profit: 0 });
    }
    for (const tx of transactions) {
      const key = tx.created_at.slice(0, 10);
      const bucket = dailyMap.get(key);
      if (bucket) {
        if (tx.type === 'sale') {
          bucket.revenue += tx.gross_amount;
          bucket.profit += tx.net_profit;
        } else {
          bucket.spending += tx.gross_amount;
        }
      }
    }

    res.json({
      stats: {
        totalSales: totalSalesCount,
        totalPurchases: totalPurchasesCount,
        totalRevenue,
        totalSpending,
        estimatedProfit,
        estimatedLoss,
        netBalance: estimatedProfit - estimatedLoss,
        completedOrders,
        activeListings,
        pendingOrders,
      },
      chartSeries: Array.from(dailyMap.values()),
      transactions,
    });
  });

  // ---------- SAFETY, REPORTING & APPEALS ----------

  app.post('/api/reports', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const targetType = req.body?.targetType === 'user' ? 'user' : 'product';
    const targetId = Number(req.body?.targetId);
    const reason = String(req.body?.reason ?? '').trim();
    const details = String(req.body?.details ?? '').trim().slice(0, 1000);
    const severityRaw = String(req.body?.severity ?? 'medium');
    const severity = ['low', 'medium', 'high', 'critical'].includes(severityRaw) ? severityRaw : 'medium';

    if (!Number.isInteger(targetId) || targetId <= 0 || reason.length < 3) {
      res.status(400).json({ error: 'Please specify a valid reason for your report.' });
      return;
    }

    db.prepare(
      `INSERT INTO reports (reporter_id, target_type, target_id, reason, details, severity, status)
       VALUES (?, ?, ?, ?, ?, ?, 'open')`
    ).run(user.id, targetType, targetId, reason, details, severity);

    res.status(201).json({ ok: true, message: 'Thank you. Your safety report has been submitted to VinSchool moderators.' });
  });

  app.get('/api/account/moderation', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const actions = db
      .prepare('SELECT * FROM moderation_actions WHERE user_id = ? ORDER BY id DESC')
      .all(user.id);
    const appeals = db
      .prepare('SELECT * FROM appeals WHERE user_id = ? ORDER BY id DESC')
      .all(user.id);
    res.json({
      penalty_level: user.penalty_level,
      suspended_until: user.suspended_until,
      suspension_reason: user.suspension_reason,
      actions,
      appeals,
    });
  });

  app.post('/api/appeals', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const message = String(req.body?.message ?? '').trim();
    if (message.length < 15 || message.length > 1500) {
      res.status(400).json({ error: 'Please explain your appeal clearly (15–1500 characters).' });
      return;
    }
    const latestAction = db
      .prepare('SELECT id FROM moderation_actions WHERE user_id = ? ORDER BY id DESC LIMIT 1')
      .get(user.id) as { id: number } | undefined;

    db.prepare('INSERT INTO appeals (user_id, moderation_action_id, message) VALUES (?, ?, ?)').run(
      user.id,
      latestAction?.id ?? null,
      message
    );
    res.status(201).json({ ok: true, message: 'Your appeal has been submitted for VinSchool staff review.' });
  });

  // ---------- ADMIN DASHBOARD ----------

  app.get('/api/admin/overview', requireAuth, requireAdmin, (_req: AuthedRequest, res: Response) => {
    const totalStudents = (db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'student'").get() as { c: number }).c;
    const verifiedStudents = (
      db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'student' AND is_verified = 1").get() as { c: number }
    ).c;
    const activeListings = (db.prepare("SELECT COUNT(*) as c FROM products WHERE status = 'active'").get() as { c: number }).c;
    const totalOrders = (db.prepare('SELECT COUNT(*) as c FROM orders').get() as { c: number }).c;
    const totalVolume = (
      db.prepare("SELECT COALESCE(SUM(total_price), 0) as v FROM orders WHERE status != 'cancelled'").get() as { v: number }
    ).v;
    const openReports = (db.prepare("SELECT COUNT(*) as c FROM reports WHERE status IN ('open', 'investigating')").get() as { c: number }).c;
    const pendingAppeals = (db.prepare("SELECT COUNT(*) as c FROM appeals WHERE status = 'pending'").get() as { c: number }).c;
    const suspendedUsers = (
      db
        .prepare("SELECT COUNT(*) as c FROM users WHERE penalty_level IN ('listing_restricted', 'temp_suspended', 'long_suspended', 'banned')")
        .get() as { c: number }
    ).c;

    const recentTransactions = db
      .prepare(
        `SELECT o.id, o.order_number, o.total_price, o.platform_fee, o.status, o.created_at,
                p.title as product_title, b.full_name as buyer_name, s.full_name as seller_name
         FROM orders o
         JOIN products p ON o.product_id = p.id
         JOIN users b ON o.buyer_id = b.id
         JOIN users s ON o.seller_id = s.id
         ORDER BY o.id DESC LIMIT 15`
      )
      .all();

    res.json({
      metrics: {
        totalStudents,
        verifiedStudents,
        activeListings,
        totalOrders,
        totalVolume,
        openReports,
        pendingAppeals,
        suspendedUsers,
      },
      recentTransactions,
    });
  });

  app.get('/api/admin/students', requireAuth, requireAdmin, (_req: AuthedRequest, res: Response) => {
    const students = db
      .prepare(
        `SELECT u.id, u.email, u.full_name, u.campus, u.grade, u.is_verified, u.verification_status,
                u.penalty_level, u.suspended_until, u.suspension_reason, u.rating_avg, u.created_at,
                (SELECT COUNT(*) FROM products p WHERE p.seller_id = u.id) as listing_count,
                (SELECT COUNT(*) FROM orders o WHERE o.buyer_id = u.id OR o.seller_id = u.id) as order_count
         FROM users u WHERE u.role = 'student' ORDER BY u.id DESC`
      )
      .all();
    res.json({ students });
  });

  app.patch('/api/admin/students/:id/verify', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    const studentId = Number(req.params.id);
    const verified = Boolean(req.body?.verified);
    db.prepare('UPDATE users SET is_verified = ?, verification_status = ? WHERE id = ? AND role = ?').run(
      verified ? 1 : 0,
      verified ? 'verified' : 'unverified',
      studentId,
      'student'
    );
    res.json({ ok: true });
  });

  app.post('/api/admin/students/:id/penalty', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    const studentId = Number(req.params.id);
    const adminId = req.user!.id;
    const actionType = String(req.body?.actionType ?? 'warning');
    const reason = String(req.body?.reason ?? '').trim();
    const durationDays = req.body?.durationDays ? Math.max(1, Math.round(Number(req.body.durationDays))) : null;

    const mapActionToLevel: Record<string, string> = {
      warning: 'warning',
      listing_restriction: 'listing_restricted',
      temp_suspension: 'temp_suspended',
      long_suspension: 'long_suspended',
      permanent_ban: 'banned',
      reinstated: 'none',
    };

    const penaltyLevel = mapActionToLevel[actionType];
    if (!penaltyLevel || reason.length < 4) {
      res.status(400).json({ error: 'Valid penalty action and reason are required.' });
      return;
    }

    const expiresAt =
      durationDays && (actionType === 'listing_restriction' || actionType === 'temp_suspension' || actionType === 'long_suspension')
        ? new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000).toISOString()
        : null;

    db.prepare(`UPDATE users SET penalty_level = ?, suspended_until = ?, suspension_reason = ? WHERE id = ? AND role = 'student'`).run(
      penaltyLevel,
      expiresAt,
      actionType === 'reinstated' ? '' : reason,
      studentId
    );

    db.prepare(
      `INSERT INTO moderation_actions (user_id, admin_id, action_type, reason, duration_days, expires_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(studentId, adminId, actionType, reason, durationDays, expiresAt);

    res.json({ ok: true });
  });

  app.get('/api/admin/reports', requireAuth, requireAdmin, (_req: AuthedRequest, res: Response) => {
    const reports = db
      .prepare(
        `SELECT r.*, u.full_name as reporter_name, u.email as reporter_email,
                CASE WHEN r.target_type = 'product' THEN (SELECT title FROM products WHERE id = r.target_id)
                     ELSE (SELECT full_name FROM users WHERE id = r.target_id) END as target_label
         FROM reports r
         JOIN users u ON r.reporter_id = u.id
         ORDER BY CASE WHEN r.status = 'open' THEN 0 WHEN r.status = 'investigating' THEN 1 ELSE 2 END, r.id DESC`
      )
      .all();
    res.json({ reports });
  });

  app.patch('/api/admin/reports/:id', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    const reportId = Number(req.params.id);
    const status = String(req.body?.status ?? 'resolved');
    const adminNotes = String(req.body?.adminNotes ?? '').trim();
    const removeTargetListing = Boolean(req.body?.removeTargetListing);

    const report = db.prepare('SELECT * FROM reports WHERE id = ?').get(reportId) as
      | { id: number; target_type: string; target_id: number }
      | undefined;

    if (!report) {
      res.status(404).json({ error: 'Report not found.' });
      return;
    }

    if (removeTargetListing && report.target_type === 'product') {
      const prod = db.prepare('SELECT seller_id, title FROM products WHERE id = ?').get(report.target_id) as
        | { seller_id: number; title: string }
        | undefined;
      if (prod) {
        db.prepare("UPDATE products SET status = 'removed', updated_at = datetime('now') WHERE id = ?").run(report.target_id);
        db.prepare(
          `INSERT INTO moderation_actions (user_id, admin_id, action_type, reason)
           VALUES (?, ?, 'listing_removed', ?)`
        ).run(prod.seller_id, req.user!.id, `Removed listing "${prod.title}" following report #${report.id}`);
      }
    }

    db.prepare(`UPDATE reports SET status = ?, admin_notes = ?, resolved_at = datetime('now') WHERE id = ?`).run(
      status,
      adminNotes,
      reportId
    );
    res.json({ ok: true });
  });

  app.get('/api/admin/appeals', requireAuth, requireAdmin, (_req: AuthedRequest, res: Response) => {
    const appeals = db
      .prepare(
        `SELECT a.*, u.full_name as student_name, u.email as student_email, u.penalty_level, u.suspension_reason
         FROM appeals a
         JOIN users u ON a.user_id = u.id
         ORDER BY CASE WHEN a.status = 'pending' THEN 0 ELSE 1 END, a.id DESC`
      )
      .all();
    res.json({ appeals });
  });

  app.patch('/api/admin/appeals/:id', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    const appealId = Number(req.params.id);
    const decision = req.body?.decision === 'approved' ? 'approved' : 'rejected';
    const adminResponse = String(req.body?.adminResponse ?? '').trim();

    const appeal = db.prepare('SELECT * FROM appeals WHERE id = ?').get(appealId) as { id: number; user_id: number } | undefined;
    if (!appeal) {
      res.status(404).json({ error: 'Appeal not found.' });
      return;
    }

    db.prepare(`UPDATE appeals SET status = ?, admin_response = ?, reviewed_at = datetime('now') WHERE id = ?`).run(
      decision,
      adminResponse,
      appealId
    );

    if (decision === 'approved') {
      db.prepare(`UPDATE users SET penalty_level = 'none', suspended_until = NULL, suspension_reason = '' WHERE id = ?`).run(
        appeal.user_id
      );
      db.prepare(
        `INSERT INTO moderation_actions (user_id, admin_id, action_type, reason)
         VALUES (?, ?, 'reinstated', ?)`
      ).run(appeal.user_id, req.user!.id, `Appeal #${appeal.id} approved: ${adminResponse || 'Account reinstated.'}`);
    }

    res.json({ ok: true });
  });

  app.get('/api/admin/products', requireAuth, requireAdmin, (_req: AuthedRequest, res: Response) => {
    const products = db
      .prepare(
        `SELECT p.*, c.name as category_name, u.full_name as seller_name, u.email as seller_email
         FROM products p
         JOIN categories c ON p.category_id = c.id
         JOIN users u ON p.seller_id = u.id
         ORDER BY p.id DESC`
      )
      .all() as Array<Record<string, unknown>>;

    res.json({
      products: products.map((p) => ({
        ...p,
        images: safeParseImages(String(p.images ?? '[]')),
      })),
    });
  });

  app.patch('/api/admin/products/:id', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT seller_id, title, status, is_featured FROM products WHERE id = ?').get(id) as
      | { seller_id: number; title: string; status: string; is_featured: number }
      | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const nextFeatured = req.body?.is_featured !== undefined ? (req.body.is_featured ? 1 : 0) : existing.is_featured;
    const nextStatus = req.body?.status !== undefined ? String(req.body.status) : existing.status;

    db.prepare("UPDATE products SET is_featured = ?, status = ?, updated_at = datetime('now') WHERE id = ?").run(
      nextFeatured,
      nextStatus,
      id
    );

    if (nextStatus === 'removed' && existing.status !== 'removed') {
      db.prepare(
        `INSERT INTO moderation_actions (user_id, admin_id, action_type, reason)
         VALUES (?, ?, 'listing_removed', ?)`
      ).run(existing.seller_id, req.user!.id, `Admin removed listing "${existing.title}"`);
    }

    res.json({ ok: true });
  });

  app.get('/api/admin/moderation-history', requireAuth, requireAdmin, (_req: AuthedRequest, res: Response) => {
    const history = db
      .prepare(
        `SELECT m.*, u.full_name as user_name, u.email as user_email, a.full_name as admin_name
         FROM moderation_actions m
         JOIN users u ON m.user_id = u.id
         LEFT JOIN users a ON m.admin_id = a.id
         ORDER BY m.id DESC LIMIT 100`
      )
      .all();
    res.json({ history });
  });

  app.post('/api/admin/categories', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    const name = String(req.body?.name ?? '').trim();
    const description = String(req.body?.description ?? '').trim();
    if (name.length < 2 || name.length > 50) {
      res.status(400).json({ error: 'Category name must be 2–50 characters.' });
      return;
    }
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    try {
      const result = db
        .prepare('INSERT INTO categories (name, slug, description, is_active, sort_order) VALUES (?, ?, ?, 1, 99)')
        .run(name, slug, description);
      res.status(201).json({ category: db.prepare('SELECT * FROM categories WHERE id = ?').get(result.lastInsertRowid) });
    } catch {
      res.status(409).json({ error: 'Category already exists.' });
    }
  });

  app.patch('/api/admin/categories/:id', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    const id = Number(req.params.id);
    const isActive = req.body?.is_active !== undefined ? (req.body.is_active ? 1 : 0) : undefined;
    if (isActive !== undefined) {
      db.prepare('UPDATE categories SET is_active = ? WHERE id = ?').run(isActive, id);
    }
    res.json({ ok: true });
  });

  // ---------- VITE / PRODUCTION STATIC SERVING ----------

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VinSchool Student Marketplace running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
