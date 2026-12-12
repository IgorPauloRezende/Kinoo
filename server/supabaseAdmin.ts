import {createClient, type SupabaseClient, type User} from '@supabase/supabase-js';
import crypto from 'node:crypto';

export type SecurityTokenPurpose = 'email_confirm' | 'password_reset' | 'otp_verify';

export interface StoredSecurityToken {
  tokenId: string;
  userId: string | null;
  email: string;
  purpose: SecurityTokenPurpose;
  tokenHash: string;
  supabaseTokenHash?: string | null;
  attempts: number;
  maxAttempts: number;
  expiresAt: number;
  consumedAt: number | null;
}

export const OTP_TTL_MINUTES = 10;
export const LINK_TTL_MINUTES = 30;
export const OTP_MAX_ATTEMPTS = 5;

let adminClient: SupabaseClient | null = null;
let cachedAdminSignature = '';

const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

const memoryTokensByHash = new Map<string, StoredSecurityToken>();
const memoryLatestOtpByEmail = new Map<string, string>();
const memoryWelcomeSentByUserId = new Set<string>();

function getTokenSecret(): string {
  const envSecret = process.env.AUTH_TOKEN_SECRET?.trim();
  return envSecret && envSecret.length >= 16 ? envSecret : EPHEMERAL_FALLBACK_SECRET;
}

export function getSupabaseUrl(): string | null {
  const url =
    process.env.SUPABASE_URL?.trim() ||
    process.env.VITE_SUPABASE_URL?.trim() ||
    '';
  return url.length > 0 ? url.replace(/\/+$/, '') : null;
}

export function getSupabaseServiceRoleKey(): string | null {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return key && key.length > 0 ? key : null;
}

export function isSupabaseAdminConfigured(): boolean {
  return Boolean(getSupabaseUrl() && getSupabaseServiceRoleKey());
}

export function getSupabaseAdmin(): SupabaseClient | null {
  const url = getSupabaseUrl();
  const key = getSupabaseServiceRoleKey();
  if (!url || !key) return null;

  const signature = `${url}:${key.slice(0, 10)}`;
  if (!adminClient || cachedAdminSignature !== signature) {
    adminClient = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
    cachedAdminSignature = signature;
  }
  return adminClient;
}

export function hashSecurityValue(rawValue: string): string {
  return crypto.createHmac('sha256', getTokenSecret()).update(rawValue).digest('hex');
}

export function timingSafeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function generateOpaqueToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

export function generateSixDigitOtp(): string {
  return String(crypto.randomInt(100000, 1000000));
}

function pruneExpiredMemoryTokens(now = Date.now()): void {
  for (const [hash, record] of memoryTokensByHash.entries()) {
    if (record.expiresAt + 15 * 60_000 < now) {
      memoryTokensByHash.delete(hash);
    }
  }
}

export async function issueActionLinkToken(params: {
  userId: string;
  email: string;
  purpose: 'email_confirm' | 'password_reset';
  supabaseTokenHash?: string | null;
  ttlMinutes?: number;
}): Promise<{rawToken: string; expiresInMinutes: number}> {
  const ttlMinutes = params.ttlMinutes ?? LINK_TTL_MINUTES;
  const rawToken = generateOpaqueToken();
  const tokenHash = hashSecurityValue(`${params.purpose}:${rawToken}`);
  const expiresAt = Date.now() + ttlMinutes * 60_000;
  const normalizedEmail = params.email.trim().toLowerCase();

  pruneExpiredMemoryTokens();
  const record: StoredSecurityToken = {
    tokenId: crypto.randomUUID(),
    userId: params.userId,
    email: normalizedEmail,
    purpose: params.purpose,
    tokenHash,
    supabaseTokenHash: params.supabaseTokenHash ?? null,
    attempts: 0,
    maxAttempts: 1,
    expiresAt,
    consumedAt: null,
  };
  memoryTokensByHash.set(tokenHash, record);

  const supabase = getSupabaseAdmin();
  if (supabase) {
    try {
      await supabase.from('auth_security_tokens').insert({
        id: record.tokenId,
        user_id: params.userId,
        email: normalizedEmail,
        purpose: params.purpose,
        token_hash: tokenHash,
        supabase_token_hash: params.supabaseTokenHash ?? null,
        attempts: 0,
        max_attempts: 1,
        expires_at: new Date(expiresAt).toISOString(),
      });
    } catch {
      // Optional table might not exist yet before user runs schema.sql; memory store keeps single-use protection active.
    }
  }

  return {rawToken, expiresInMinutes: ttlMinutes};
}

export async function peekActionLinkToken(params: {
  rawToken: string;
  purpose: 'email_confirm' | 'password_reset';
}): Promise<{valid: true} | {valid: false; reason: 'TOKEN_INVALID' | 'TOKEN_EXPIRED' | 'TOKEN_USED'}> {
  const trimmed = params.rawToken.trim();
  if (trimmed.length < 16) {
    return {valid: false, reason: 'TOKEN_INVALID'};
  }

  const tokenHash = hashSecurityValue(`${params.purpose}:${trimmed}`);
  const now = Date.now();

  const supabase = getSupabaseAdmin();
  if (supabase) {
    try {
      const {data, error} = await supabase
        .from('auth_security_tokens')
        .select('expires_at, consumed_at')
        .eq('token_hash', tokenHash)
        .eq('purpose', params.purpose)
        .maybeSingle();

      if (!error && data) {
        if (data.consumed_at) return {valid: false, reason: 'TOKEN_USED'};
        const expMs = new Date(data.expires_at).getTime();
        if (Number.isNaN(expMs) || now > expMs) return {valid: false, reason: 'TOKEN_EXPIRED'};
        return {valid: true};
      }
    } catch {
      // Fall back to memory map
    }
  }

  const memRecord = memoryTokensByHash.get(tokenHash);
  if (!memRecord || memRecord.purpose !== params.purpose) {
    return {valid: false, reason: 'TOKEN_INVALID'};
  }
  if (memRecord.consumedAt !== null) {
    return {valid: false, reason: 'TOKEN_USED'};
  }
  if (now > memRecord.expiresAt) {
    return {valid: false, reason: 'TOKEN_EXPIRED'};
  }
  return {valid: true};
}

export async function consumeActionLinkToken(params: {
  rawToken: string;
  purpose: 'email_confirm' | 'password_reset';
}): Promise<
  | {ok: true; userId: string | null; email: string; supabaseTokenHash?: string | null}
  | {ok: false; reason: 'TOKEN_INVALID' | 'TOKEN_EXPIRED' | 'TOKEN_USED'}
> {
  const trimmed = params.rawToken.trim();
  if (trimmed.length < 16) {
    return {ok: false, reason: 'TOKEN_INVALID'};
  }

  const tokenHash = hashSecurityValue(`${params.purpose}:${trimmed}`);
  const now = Date.now();

  const supabase = getSupabaseAdmin();
  if (supabase) {
    try {
      const {data, error} = await supabase
        .from('auth_security_tokens')
        .select('id, user_id, email, purpose, supabase_token_hash, expires_at, consumed_at')
        .eq('token_hash', tokenHash)
        .eq('purpose', params.purpose)
        .maybeSingle();

      if (!error && data) {
        if (data.consumed_at) {
          return {ok: false, reason: 'TOKEN_USED'};
        }
        const expMs = new Date(data.expires_at).getTime();
        if (Number.isNaN(expMs) || now > expMs) {
          return {ok: false, reason: 'TOKEN_EXPIRED'};
        }

        const consumedIso = new Date(now).toISOString();
        const {data: updated, error: updErr} = await supabase
          .from('auth_security_tokens')
          .update({consumed_at: consumedIso})
          .eq('id', data.id)
          .is('consumed_at', null)
          .select('id')
          .maybeSingle();

        if (updErr || !updated) {
          return {ok: false, reason: 'TOKEN_USED'};
        }

        const memRecord = memoryTokensByHash.get(tokenHash);
        if (memRecord) memRecord.consumedAt = now;

        return {
          ok: true,
          userId: data.user_id,
          email: data.email,
          supabaseTokenHash: data.supabase_token_hash,
        };
      }
    } catch {
      // Fall back to in-memory store below
    }
  }

  const memRecord = memoryTokensByHash.get(tokenHash);
  if (!memRecord || memRecord.purpose !== params.purpose) {
    return {ok: false, reason: 'TOKEN_INVALID'};
  }
  if (memRecord.consumedAt !== null) {
    return {ok: false, reason: 'TOKEN_USED'};
  }
  if (now > memRecord.expiresAt) {
    return {ok: false, reason: 'TOKEN_EXPIRED'};
  }

  memRecord.consumedAt = now;
  return {
    ok: true,
    userId: memRecord.userId,
    email: memRecord.email,
    supabaseTokenHash: memRecord.supabaseTokenHash,
  };
}

export async function issueOtpCode(params: {
  userId: string;
  email: string;
}): Promise<{code: string; expiresInMinutes: number; maxAttempts: number}> {
  const normalizedEmail = params.email.trim().toLowerCase();
  const code = generateSixDigitOtp();
  const tokenHash = hashSecurityValue(`otp:${normalizedEmail}:${code}`);
  const now = Date.now();
  const expiresAt = now + OTP_TTL_MINUTES * 60_000;

  pruneExpiredMemoryTokens(now);

  // Invalidate previous unconsumed OTPs for the same email
  const prevHash = memoryLatestOtpByEmail.get(normalizedEmail);
  if (prevHash) {
    const prevRecord = memoryTokensByHash.get(prevHash);
    if (prevRecord && prevRecord.consumedAt === null) {
      prevRecord.consumedAt = now;
    }
  }

  const record: StoredSecurityToken = {
    tokenId: crypto.randomUUID(),
    userId: params.userId,
    email: normalizedEmail,
    purpose: 'otp_verify',
    tokenHash,
    attempts: 0,
    maxAttempts: OTP_MAX_ATTEMPTS,
    expiresAt,
    consumedAt: null,
  };

  memoryTokensByHash.set(tokenHash, record);
  memoryLatestOtpByEmail.set(normalizedEmail, tokenHash);

  const supabase = getSupabaseAdmin();
  if (supabase) {
    try {
      await supabase
        .from('auth_security_tokens')
        .update({consumed_at: new Date(now).toISOString()})
        .eq('purpose', 'otp_verify')
        .ilike('email', normalizedEmail)
        .is('consumed_at', null);

      await supabase.from('auth_security_tokens').insert({
        id: record.tokenId,
        user_id: params.userId,
        email: normalizedEmail,
        purpose: 'otp_verify',
        token_hash: tokenHash,
        attempts: 0,
        max_attempts: OTP_MAX_ATTEMPTS,
        expires_at: new Date(expiresAt).toISOString(),
      });
    } catch {
      // Fallback to in-memory protection if schema table not yet created
    }
  }

  return {
    code,
    expiresInMinutes: OTP_TTL_MINUTES,
    maxAttempts: OTP_MAX_ATTEMPTS,
  };
}

export async function verifyOtpCode(params: {
  email: string;
  code: string;
}): Promise<
  | {ok: true; userId: string | null; email: string}
  | {
      ok: false;
      reason: 'OTP_INVALID' | 'OTP_EXPIRED' | 'OTP_USED' | 'OTP_MAX_ATTEMPTS';
      remainingAttempts?: number;
    }
> {
  const normalizedEmail = params.email.trim().toLowerCase();
  const cleanedCode = params.code.trim();
  if (!/^\d{6}$/.test(cleanedCode)) {
    return {ok: false, reason: 'OTP_INVALID'};
  }

  const submittedHash = hashSecurityValue(`otp:${normalizedEmail}:${cleanedCode}`);
  const now = Date.now();

  const supabase = getSupabaseAdmin();
  if (supabase) {
    try {
      const {data, error} = await supabase
        .from('auth_security_tokens')
        .select('id, user_id, email, token_hash, attempts, max_attempts, expires_at, consumed_at')
        .eq('purpose', 'otp_verify')
        .ilike('email', normalizedEmail)
        .order('created_at', {ascending: false})
        .limit(1)
        .maybeSingle();

      if (!error && data) {
        if (data.consumed_at) {
          return {ok: false, reason: 'OTP_USED'};
        }
        const expMs = new Date(data.expires_at).getTime();
        if (Number.isNaN(expMs) || now > expMs) {
          return {ok: false, reason: 'OTP_EXPIRED'};
        }
        if (data.attempts >= data.max_attempts) {
          return {ok: false, reason: 'OTP_MAX_ATTEMPTS', remainingAttempts: 0};
        }

        if (!timingSafeEqualHex(submittedHash, data.token_hash)) {
          const nextAttempts = data.attempts + 1;
          const reachedMax = nextAttempts >= data.max_attempts;
          await supabase
            .from('auth_security_tokens')
            .update({
              attempts: nextAttempts,
              ...(reachedMax ? {consumed_at: new Date(now).toISOString()} : {}),
            })
            .eq('id', data.id);

          return {
            ok: false,
            reason: reachedMax ? 'OTP_MAX_ATTEMPTS' : 'OTP_INVALID',
            remainingAttempts: Math.max(0, data.max_attempts - nextAttempts),
          };
        }

        const {data: consumedRow, error: consumeErr} = await supabase
          .from('auth_security_tokens')
          .update({consumed_at: new Date(now).toISOString()})
          .eq('id', data.id)
          .is('consumed_at', null)
          .select('id')
          .maybeSingle();

        if (consumeErr || !consumedRow) {
          return {ok: false, reason: 'OTP_USED'};
        }

        const latestMemHash = memoryLatestOtpByEmail.get(normalizedEmail);
        if (latestMemHash) {
          const memRecord = memoryTokensByHash.get(latestMemHash);
          if (memRecord) memRecord.consumedAt = now;
        }

        return {ok: true, userId: data.user_id, email: data.email};
      }
    } catch {
      // Fall back to memory tracking below
    }
  }

  const latestHash = memoryLatestOtpByEmail.get(normalizedEmail);
  if (!latestHash) {
    return {ok: false, reason: 'OTP_INVALID'};
  }
  const record = memoryTokensByHash.get(latestHash);
  if (!record) {
    return {ok: false, reason: 'OTP_INVALID'};
  }
  if (record.consumedAt !== null) {
    return {ok: false, reason: 'OTP_USED'};
  }
  if (now > record.expiresAt) {
    return {ok: false, reason: 'OTP_EXPIRED'};
  }
  if (record.attempts >= record.maxAttempts) {
    return {ok: false, reason: 'OTP_MAX_ATTEMPTS', remainingAttempts: 0};
  }

  if (!timingSafeEqualHex(submittedHash, record.tokenHash)) {
    record.attempts += 1;
    const reachedMax = record.attempts >= record.maxAttempts;
    if (reachedMax) {
      record.consumedAt = now;
    }
    return {
      ok: false,
      reason: reachedMax ? 'OTP_MAX_ATTEMPTS' : 'OTP_INVALID',
      remainingAttempts: Math.max(0, record.maxAttempts - record.attempts),
    };
  }

  record.consumedAt = now;
  return {ok: true, userId: record.userId, email: record.email};
}

export async function findUserByEmail(email: string): Promise<User | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;
  const target = email.trim().toLowerCase();

  // Check profiles table first when available for O(1) indexed lookup
  try {
    const {data: profileRow} = await supabase
      .from('profiles')
      .select('id')
      .ilike('email', target)
      .maybeSingle();

    if (profileRow?.id) {
      const {data: byId} = await supabase.auth.admin.getUserById(profileRow.id);
      if (byId.user) return byId.user;
    }
  } catch {
    // Profiles table might not be created yet; fall back to paginated admin listing
  }

  let page = 1;
  while (page <= 10) {
    const {data, error} = await supabase.auth.admin.listUsers({page, perPage: 200});
    if (error || !data?.users?.length) break;
    const match = data.users.find((u) => u.email?.toLowerCase() === target);
    if (match) return match;
    if (data.users.length < 200) break;
    page += 1;
  }

  return null;
}

export async function verifySupabaseBearerToken(
  authorizationHeader?: string,
): Promise<{user: User | null; error?: 'MISSING_TOKEN' | 'INVALID_TOKEN' | 'NOT_CONFIGURED'}> {
  if (!authorizationHeader || !authorizationHeader.startsWith('Bearer ')) {
    return {user: null, error: 'MISSING_TOKEN'};
  }

  const token = authorizationHeader.slice('Bearer '.length).trim();
  if (!token) {
    return {user: null, error: 'MISSING_TOKEN'};
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return {user: null, error: 'NOT_CONFIGURED'};
  }

  const {data, error} = await supabase.auth.getUser(token);
  if (error || !data.user) {
    return {user: null, error: 'INVALID_TOKEN'};
  }

  return {user: data.user};
}

export async function markWelcomeEmailSentOnce(userId: string): Promise<boolean> {
  if (memoryWelcomeSentByUserId.has(userId)) {
    return false;
  }
  memoryWelcomeSentByUserId.add(userId);

  const supabase = getSupabaseAdmin();
  if (!supabase) return true;

  try {
    const {data: row, error} = await supabase
      .from('profiles')
      .select('welcome_email_sent_at')
      .eq('id', userId)
      .maybeSingle();

    if (!error && row) {
      if (row.welcome_email_sent_at) {
        return false;
      }
      await supabase
        .from('profiles')
        .update({
          email_verified_at: new Date().toISOString(),
          welcome_email_sent_at: new Date().toISOString(),
        })
        .eq('id', userId)
        .is('welcome_email_sent_at', null);
    }
  } catch {
    // Memory guard already prevents duplicate welcome sends during process lifetime
  }

  return true;
}
