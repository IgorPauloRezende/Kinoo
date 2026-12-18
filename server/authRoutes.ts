import express, {type Request, type Response} from 'express';
import {resolvePublicAppUrl} from './cors.ts';
import {
  buildConfirmationEmail,
  buildOtpEmail,
  buildRecoveryEmail,
  buildWelcomeEmail,
  type EmailLocale,
} from './emailTemplates.ts';
import {emailCooldownTracker, enforceRateLimit} from './rateLimit.ts';
import {isResendConfigured, sendTransactionalEmail} from './resendClient.ts';
import {
  LINK_TTL_MINUTES,
  OTP_MAX_ATTEMPTS,
  OTP_TTL_MINUTES,
  consumeActionLinkToken,
  findUserByEmail,
  getSupabaseAdmin,
  isSupabaseAdminConfigured,
  issueActionLinkToken,
  issueOtpCode,
  markWelcomeEmailSentOnce,
  peekActionLinkToken,
  verifyOtpCode,
  verifySupabaseBearerToken,
} from './supabaseAdmin.ts';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const VALID_PLANS = new Set(['ads', 'standard', 'premium']);
const VALID_AVATAR_PRESETS = new Set([
  'preset:crimson',
  'preset:noir',
  'preset:cobalt',
  'preset:emerald',
]);
const ICON_ID_REGEX = /^icon:[A-Za-z0-9_-]{4,16}$/;
const DATA_IMAGE_REGEX = /^data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]{16,260000}$/;

function validateAvatarUrl(raw: unknown): string | null | undefined | false {
  if (raw === undefined) return undefined;
  if (raw === null) return null;
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (ICON_ID_REGEX.test(trimmed)) return trimmed;
  if (VALID_AVATAR_PRESETS.has(trimmed)) return trimmed;
  if (DATA_IMAGE_REGEX.test(trimmed)) return trimmed;
  return false;
}

function resolveLocale(raw: unknown): EmailLocale {
  if (raw === 'en' || raw === 'es' || raw === 'pt') return raw;
  return 'pt';
}

function validateName(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  if (cleaned.length < 2 || cleaned.length > 80) return null;
  if (/[\r\n\t<>]/.test(cleaned)) return null;
  return cleaned;
}

function validateEmail(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toLowerCase();
  if (cleaned.length < 5 || cleaned.length > 254) return null;
  if (!EMAIL_REGEX.test(cleaned)) return null;
  return cleaned;
}

function validatePassword(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  if (raw.length < 8 || raw.length > 128) return null;
  if (!/[A-Za-zÀ-ÿ]/.test(raw) || !/\d/.test(raw)) return null;
  return raw;
}

function resolveUserDisplayName(user: {email?: string; user_metadata?: Record<string, unknown>}): string {
  const metaName =
    typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name.trim() : '';
  if (metaName) return metaName;
  if (user.email) return user.email.split('@')[0] || 'Membro Kinoo';
  return 'Membro Kinoo';
}

export function createAuthRouter(): express.Router {
  const router = express.Router();

  router.get('/auth/status', (_req: Request, res: Response) => {
    const supabaseServerConfigured = isSupabaseAdminConfigured();
    const supabaseClientConfigured = Boolean(
      (process.env.VITE_SUPABASE_URL?.trim() || process.env.SUPABASE_URL?.trim()) &&
        process.env.VITE_SUPABASE_ANON_KEY?.trim(),
    );
    const resendConfigured = isResendConfigured();

    res.json({
      ok: true,
      supabaseConfigured: supabaseServerConfigured && supabaseClientConfigured,
      supabaseServerConfigured,
      supabaseClientConfigured,
      resendConfigured,
      authReady: supabaseServerConfigured && supabaseClientConfigured && resendConfigured,
    });
  });

  router.post('/auth/register', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const email = validateEmail(body.email);

    if (
      !enforceRateLimit(
        req,
        res,
        'auth:register',
        {windowMs: 15 * 60_000, maxAttempts: 8},
        email ?? undefined,
      )
    ) {
      return;
    }

    const name = validateName(body.name);
    const password = validatePassword(body.password);
    const locale = resolveLocale(body.locale);
    const plan =
      typeof body.plan === 'string' && VALID_PLANS.has(body.plan) ? body.plan : 'premium';
    const avatarResult = validateAvatarUrl(body.avatarUrl);

    if (!name) {
      res.status(400).json({error: 'INVALID_NAME'});
      return;
    }
    if (!email) {
      res.status(400).json({error: 'INVALID_EMAIL'});
      return;
    }
    if (!password) {
      res.status(400).json({error: 'WEAK_PASSWORD'});
      return;
    }
    if (avatarResult === false) {
      res.status(400).json({error: 'INVALID_AVATAR'});
      return;
    }

    const initialAvatar = typeof avatarResult === 'string' ? avatarResult : undefined;

    const supabase = getSupabaseAdmin();
    if (!supabase) {
      res.status(503).json({error: 'AUTH_NOT_CONFIGURED'});
      return;
    }

    try {
      const existing = await findUserByEmail(email);
      let userId: string;
      let verificationRequired = false;

      if (existing) {
        if (existing.email_confirmed_at) {
          res.status(409).json({error: 'EMAIL_ALREADY_REGISTERED'});
          return;
        }
        verificationRequired = true;
        const {data: updated, error: updateErr} = await supabase.auth.admin.updateUserById(
          existing.id,
          {
            password,
            user_metadata: {
              ...(existing.user_metadata ?? {}),
              full_name: name,
              preferred_plan: plan,
              ...(initialAvatar ? {avatar_url: initialAvatar} : {}),
            },
          },
        );
        if (updateErr || !updated.user) {
          res.status(500).json({error: 'REGISTER_FAILED'});
          return;
        }
        userId = updated.user.id;
      } else {
        const {data: created, error: createErr} = await supabase.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: {
            full_name: name,
            preferred_plan: plan,
            ...(initialAvatar ? {avatar_url: initialAvatar} : {}),
          },
        });
        if (createErr || !created.user) {
          const msg = createErr?.message?.toLowerCase() ?? '';
          if (msg.includes('already')) {
            res.status(409).json({error: 'EMAIL_ALREADY_REGISTERED'});
            return;
          }
          res.status(400).json({error: 'REGISTER_FAILED'});
          return;
        }
        userId = created.user.id;
      }

      try {
        await supabase.from('profiles').upsert(
          {
            id: userId,
            full_name: name,
            email,
            preferred_plan: plan,
          },
          {onConflict: 'id'},
        );
      } catch {
        // Ignore if schema.sql has not been applied yet
      }

      const appUrl = resolvePublicAppUrl(req);

      if (!verificationRequired) {
        let emailSent = false;
        let emailError: string | undefined;
        try {
          const welcome = buildWelcomeEmail({name, locale, appUrl});
          const sendResult = await sendTransactionalEmail({to: email, email: welcome});
          emailSent = sendResult.sent;
          emailError = sendResult.sent ? undefined : sendResult.reason;
          if (sendResult.sent) {
            await markWelcomeEmailSentOnce(userId);
          }
        } catch {
          // Non-fatal: welcome email failure must never block account access
        }

        res.status(201).json({
          ok: true,
          verificationRequired: false,
          email,
          emailSent,
          emailError,
          expiresInMinutes: 0,
          otpExpiresInMinutes: 0,
        });
        return;
      }

      let supabaseTokenHash: string | null = null;
      try {
        const linkRes = await supabase.auth.admin.generateLink({
          type: 'magiclink',
          email,
          options: {redirectTo: appUrl},
        });
        supabaseTokenHash = linkRes.data?.properties?.hashed_token ?? null;
      } catch {
        // Non-fatal: our single-use confirmation token still verifies via Admin API
      }

      const {rawToken, expiresInMinutes} = await issueActionLinkToken({
        userId,
        email,
        purpose: 'email_confirm',
        supabaseTokenHash,
        ttlMinutes: LINK_TTL_MINUTES,
      });

      const otp = await issueOtpCode({userId, email});
      const confirmUrl = `${appUrl}/?kinoo_auth=confirm&token=${encodeURIComponent(rawToken)}`;
      const renderedEmail = buildConfirmationEmail({
        name,
        confirmUrl,
        otpCode: otp.code,
        expiresInMinutes,
        locale,
        appUrl,
      });

      const sendResult = await sendTransactionalEmail({to: email, email: renderedEmail});

      res.status(201).json({
        ok: true,
        verificationRequired: true,
        email,
        emailSent: sendResult.sent,
        emailError: sendResult.sent ? undefined : sendResult.reason,
        expiresInMinutes,
        otpExpiresInMinutes: otp.expiresInMinutes,
      });
    } catch (err) {
      console.error('Auth register error:', err instanceof Error ? err.message : 'unknown');
      res.status(500).json({error: 'REGISTER_FAILED'});
    }
  });

  router.post('/auth/resend-confirmation', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const email = validateEmail(body.email);
    const locale = resolveLocale(body.locale);

    if (
      !enforceRateLimit(
        req,
        res,
        'auth:resend-confirm',
        {windowMs: 15 * 60_000, maxAttempts: 6},
        email ?? undefined,
      )
    ) {
      return;
    }

    if (!email) {
      res.status(400).json({error: 'INVALID_EMAIL'});
      return;
    }

    const cooldown = emailCooldownTracker.check(`cooldown:confirm:${email}`, {
      windowMs: 45_000,
      maxAttempts: 1,
    });
    if (!cooldown.allowed) {
      res.setHeader('Retry-After', String(cooldown.retryAfterSeconds));
      res.status(429).json({
        error: 'EMAIL_COOLDOWN',
        retryAfterSeconds: cooldown.retryAfterSeconds,
      });
      return;
    }

    const supabase = getSupabaseAdmin();
    if (!supabase) {
      res.status(503).json({error: 'AUTH_NOT_CONFIGURED'});
      return;
    }

    try {
      const user = await findUserByEmail(email);
      if (!user || user.email_confirmed_at) {
        // Non-enumerating uniform response
        res.json({ok: true, emailSent: true});
        return;
      }

      const appUrl = resolvePublicAppUrl(req);
      const {rawToken, expiresInMinutes} = await issueActionLinkToken({
        userId: user.id,
        email,
        purpose: 'email_confirm',
        ttlMinutes: LINK_TTL_MINUTES,
      });
      const otp = await issueOtpCode({userId: user.id, email});
      const confirmUrl = `${appUrl}/?kinoo_auth=confirm&token=${encodeURIComponent(rawToken)}`;
      const renderedEmail = buildConfirmationEmail({
        name: resolveUserDisplayName(user),
        confirmUrl,
        otpCode: otp.code,
        expiresInMinutes,
        locale,
        appUrl,
      });

      const sendResult = await sendTransactionalEmail({to: email, email: renderedEmail});
      res.json({
        ok: true,
        emailSent: sendResult.sent,
        emailError: sendResult.sent ? undefined : sendResult.reason,
        expiresInMinutes,
      });
    } catch (err) {
      console.error('Resend confirmation error:', err instanceof Error ? err.message : 'unknown');
      res.status(500).json({error: 'SEND_EMAIL_FAILED'});
    }
  });

  router.post('/auth/send-otp', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const email = validateEmail(body.email);
    const locale = resolveLocale(body.locale);

    if (
      !enforceRateLimit(
        req,
        res,
        'auth:send-otp',
        {windowMs: 15 * 60_000, maxAttempts: 6},
        email ?? undefined,
      )
    ) {
      return;
    }

    if (!email) {
      res.status(400).json({error: 'INVALID_EMAIL'});
      return;
    }

    const cooldown = emailCooldownTracker.check(`cooldown:otp:${email}`, {
      windowMs: 45_000,
      maxAttempts: 1,
    });
    if (!cooldown.allowed) {
      res.setHeader('Retry-After', String(cooldown.retryAfterSeconds));
      res.status(429).json({
        error: 'EMAIL_COOLDOWN',
        retryAfterSeconds: cooldown.retryAfterSeconds,
      });
      return;
    }

    const supabase = getSupabaseAdmin();
    if (!supabase) {
      res.status(503).json({error: 'AUTH_NOT_CONFIGURED'});
      return;
    }

    try {
      const user = await findUserByEmail(email);
      if (!user) {
        res.json({
          ok: true,
          emailSent: true,
          expiresInMinutes: OTP_TTL_MINUTES,
          maxAttempts: OTP_MAX_ATTEMPTS,
        });
        return;
      }

      const otp = await issueOtpCode({userId: user.id, email});
      const appUrl = resolvePublicAppUrl(req);
      const renderedEmail = buildOtpEmail({
        name: resolveUserDisplayName(user),
        code: otp.code,
        expiresInMinutes: otp.expiresInMinutes,
        maxAttempts: otp.maxAttempts,
        locale,
        appUrl,
      });

      const sendResult = await sendTransactionalEmail({to: email, email: renderedEmail});
      res.json({
        ok: true,
        emailSent: sendResult.sent,
        emailError: sendResult.sent ? undefined : sendResult.reason,
        expiresInMinutes: otp.expiresInMinutes,
        maxAttempts: otp.maxAttempts,
      });
    } catch (err) {
      console.error('Send OTP error:', err instanceof Error ? err.message : 'unknown');
      res.status(500).json({error: 'SEND_EMAIL_FAILED'});
    }
  });

  router.post('/auth/verify-otp', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const email = validateEmail(body.email);
    const code = typeof body.code === 'string' ? body.code.trim() : '';
    const locale = resolveLocale(body.locale);

    if (
      !enforceRateLimit(
        req,
        res,
        'auth:verify-otp',
        {windowMs: 15 * 60_000, maxAttempts: 15},
        email ?? undefined,
      )
    ) {
      return;
    }

    if (!email) {
      res.status(400).json({error: 'INVALID_EMAIL'});
      return;
    }
    if (!/^\d{6}$/.test(code)) {
      res.status(400).json({error: 'OTP_INVALID'});
      return;
    }

    const supabase = getSupabaseAdmin();
    if (!supabase) {
      res.status(503).json({error: 'AUTH_NOT_CONFIGURED'});
      return;
    }

    try {
      const result = await verifyOtpCode({email, code});
      if (!result.ok) {
        const failed = result as {
          ok: false;
          reason: 'OTP_INVALID' | 'OTP_EXPIRED' | 'OTP_USED' | 'OTP_MAX_ATTEMPTS';
          remainingAttempts?: number;
        };
        res.status(400).json({
          error: failed.reason,
          remainingAttempts: failed.remainingAttempts,
        });
        return;
      }

      const user = result.userId
        ? (await supabase.auth.admin.getUserById(result.userId)).data.user
        : await findUserByEmail(email);

      if (!user) {
        res.status(400).json({error: 'OTP_INVALID'});
        return;
      }

      const wasAlreadyConfirmed = Boolean(user.email_confirmed_at);
      if (!wasAlreadyConfirmed) {
        await supabase.auth.admin.updateUserById(user.id, {email_confirm: true});
      }

      const shouldSendWelcome = await markWelcomeEmailSentOnce(user.id);
      if (shouldSendWelcome) {
        const appUrl = resolvePublicAppUrl(req);
        const welcomeEmail = buildWelcomeEmail({
          name: resolveUserDisplayName(user),
          locale,
          appUrl,
        });
        await sendTransactionalEmail({to: email, email: welcomeEmail});
      }

      res.json({
        ok: true,
        verified: true,
        email,
      });
    } catch (err) {
      console.error('Verify OTP error:', err instanceof Error ? err.message : 'unknown');
      res.status(500).json({error: 'VERIFY_OTP_FAILED'});
    }
  });

  router.post('/auth/confirm-email', async (req: Request, res: Response) => {
    if (!enforceRateLimit(req, res, 'auth:confirm-email', {windowMs: 15 * 60_000, maxAttempts: 20})) {
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const rawToken = typeof body.token === 'string' ? body.token.trim() : '';
    const locale = resolveLocale(body.locale);

    if (!rawToken) {
      res.status(400).json({error: 'TOKEN_INVALID'});
      return;
    }

    const supabase = getSupabaseAdmin();
    if (!supabase) {
      res.status(503).json({error: 'AUTH_NOT_CONFIGURED'});
      return;
    }

    try {
      const consumed = await consumeActionLinkToken({
        rawToken,
        purpose: 'email_confirm',
      });
      if (!consumed.ok) {
        const failed = consumed as {ok: false; reason: 'TOKEN_INVALID' | 'TOKEN_EXPIRED' | 'TOKEN_USED'};
        res.status(400).json({error: failed.reason});
        return;
      }

      const user = consumed.userId
        ? (await supabase.auth.admin.getUserById(consumed.userId)).data.user
        : await findUserByEmail(consumed.email);

      if (!user) {
        res.status(400).json({error: 'TOKEN_INVALID'});
        return;
      }

      if (!user.email_confirmed_at) {
        await supabase.auth.admin.updateUserById(user.id, {email_confirm: true});
      }

      const shouldSendWelcome = await markWelcomeEmailSentOnce(user.id);
      if (shouldSendWelcome && user.email) {
        const appUrl = resolvePublicAppUrl(req);
        const welcomeEmail = buildWelcomeEmail({
          name: resolveUserDisplayName(user),
          locale,
          appUrl,
        });
        await sendTransactionalEmail({to: user.email, email: welcomeEmail});
      }

      res.json({
        ok: true,
        verified: true,
        email: user.email ?? consumed.email,
      });
    } catch (err) {
      console.error('Confirm email error:', err instanceof Error ? err.message : 'unknown');
      res.status(500).json({error: 'CONFIRM_EMAIL_FAILED'});
    }
  });

  router.post('/auth/forgot-password', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const email = validateEmail(body.email);
    const locale = resolveLocale(body.locale);

    if (
      !enforceRateLimit(
        req,
        res,
        'auth:forgot-password',
        {windowMs: 15 * 60_000, maxAttempts: 6},
        email ?? undefined,
      )
    ) {
      return;
    }

    if (!email) {
      res.status(400).json({error: 'INVALID_EMAIL'});
      return;
    }

    const cooldown = emailCooldownTracker.check(`cooldown:recovery:${email}`, {
      windowMs: 45_000,
      maxAttempts: 1,
    });
    if (!cooldown.allowed) {
      res.setHeader('Retry-After', String(cooldown.retryAfterSeconds));
      res.status(429).json({
        error: 'EMAIL_COOLDOWN',
        retryAfterSeconds: cooldown.retryAfterSeconds,
      });
      return;
    }

    const supabase = getSupabaseAdmin();
    if (!supabase) {
      res.status(503).json({error: 'AUTH_NOT_CONFIGURED'});
      return;
    }

    if (!isResendConfigured()) {
      res.status(503).json({error: 'RESEND_NOT_CONFIGURED'});
      return;
    }

    try {
      const user = await findUserByEmail(email);
      if (!user) {
        // Uniform anti-enumeration response
        res.json({ok: true, expiresInMinutes: LINK_TTL_MINUTES});
        return;
      }

      const appUrl = resolvePublicAppUrl(req);
      let supabaseTokenHash: string | null = null;
      try {
        const linkRes = await supabase.auth.admin.generateLink({
          type: 'recovery',
          email,
          options: {redirectTo: appUrl},
        });
        supabaseTokenHash = linkRes.data?.properties?.hashed_token ?? null;
      } catch {
        // Server single-use recovery token still validates safely
      }

      const {rawToken, expiresInMinutes} = await issueActionLinkToken({
        userId: user.id,
        email,
        purpose: 'password_reset',
        supabaseTokenHash,
        ttlMinutes: LINK_TTL_MINUTES,
      });

      const resetUrl = `${appUrl}/?kinoo_auth=reset&token=${encodeURIComponent(rawToken)}`;
      const renderedEmail = buildRecoveryEmail({
        name: resolveUserDisplayName(user),
        resetUrl,
        expiresInMinutes,
        locale,
        appUrl,
      });

      const sendResult = await sendTransactionalEmail({to: email, email: renderedEmail});
      if (!sendResult.sent) {
        res.status(502).json({error: sendResult.reason ?? 'SEND_EMAIL_FAILED'});
        return;
      }

      res.json({
        ok: true,
        expiresInMinutes,
      });
    } catch (err) {
      console.error('Forgot password error:', err instanceof Error ? err.message : 'unknown');
      res.status(500).json({error: 'FORGOT_PASSWORD_FAILED'});
    }
  });

  router.post('/auth/validate-reset-token', async (req: Request, res: Response) => {
    if (!enforceRateLimit(req, res, 'auth:validate-reset', {windowMs: 15 * 60_000, maxAttempts: 25})) {
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const rawToken = typeof body.token === 'string' ? body.token.trim() : '';
    const check = await peekActionLinkToken({rawToken, purpose: 'password_reset'});
    if (!check.valid) {
      const failed = check as {valid: false; reason: 'TOKEN_INVALID' | 'TOKEN_EXPIRED' | 'TOKEN_USED'};
      res.status(400).json({valid: false, error: failed.reason});
      return;
    }
    res.json({valid: true});
  });

  router.post('/auth/reset-password', async (req: Request, res: Response) => {
    if (!enforceRateLimit(req, res, 'auth:reset-password', {windowMs: 15 * 60_000, maxAttempts: 10})) {
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const rawToken = typeof body.token === 'string' ? body.token.trim() : '';
    const password = validatePassword(body.password);

    if (!rawToken) {
      res.status(400).json({error: 'TOKEN_INVALID'});
      return;
    }
    if (!password) {
      res.status(400).json({error: 'WEAK_PASSWORD'});
      return;
    }

    const supabase = getSupabaseAdmin();
    if (!supabase) {
      res.status(503).json({error: 'AUTH_NOT_CONFIGURED'});
      return;
    }

    try {
      const consumed = await consumeActionLinkToken({
        rawToken,
        purpose: 'password_reset',
      });
      if (!consumed.ok) {
        const failed = consumed as {ok: false; reason: 'TOKEN_INVALID' | 'TOKEN_EXPIRED' | 'TOKEN_USED'};
        res.status(400).json({error: failed.reason});
        return;
      }

      const user = consumed.userId
        ? (await supabase.auth.admin.getUserById(consumed.userId)).data.user
        : await findUserByEmail(consumed.email);

      if (!user) {
        res.status(400).json({error: 'TOKEN_INVALID'});
        return;
      }

      const {error: updateErr} = await supabase.auth.admin.updateUserById(user.id, {
        password,
        ...(user.email_confirmed_at ? {} : {email_confirm: true}),
      });

      if (updateErr) {
        res.status(500).json({error: 'RESET_PASSWORD_FAILED'});
        return;
      }

      res.json({ok: true});
    } catch (err) {
      console.error('Reset password error:', err instanceof Error ? err.message : 'unknown');
      res.status(500).json({error: 'RESET_PASSWORD_FAILED'});
    }
  });

  router.post('/auth/welcome', async (req: Request, res: Response) => {
    const authResult = await verifySupabaseBearerToken(req.headers.authorization);
    if (!authResult.user) {
      res.status(authResult.error === 'NOT_CONFIGURED' ? 503 : 401).json({
        error: authResult.error ?? 'UNAUTHORIZED',
      });
      return;
    }

    const user = authResult.user;
    if (!user.email_confirmed_at || !user.email) {
      res.status(403).json({error: 'EMAIL_NOT_VERIFIED'});
      return;
    }

    const locale = resolveLocale((req.body as Record<string, unknown> | undefined)?.locale);
    const shouldSend = await markWelcomeEmailSentOnce(user.id);
    if (!shouldSend) {
      res.json({ok: true, sent: false, alreadySent: true});
      return;
    }

    const appUrl = resolvePublicAppUrl(req);
    const welcomeEmail = buildWelcomeEmail({
      name: resolveUserDisplayName(user),
      locale,
      appUrl,
    });
    const result = await sendTransactionalEmail({to: user.email, email: welcomeEmail});
    res.json({ok: true, sent: result.sent});
  });

  // Protected member account endpoints (verified Supabase JWT + verified email required)
  router.get('/account/me', async (req: Request, res: Response) => {
    const authResult = await verifySupabaseBearerToken(req.headers.authorization);
    if (!authResult.user) {
      res.status(authResult.error === 'NOT_CONFIGURED' ? 503 : 401).json({
        error: authResult.error ?? 'UNAUTHORIZED',
      });
      return;
    }

    const user = authResult.user;
    if (!user.email_confirmed_at) {
      res.status(403).json({
        error: 'EMAIL_NOT_VERIFIED',
        email: user.email ?? '',
      });
      return;
    }

    const supabase = getSupabaseAdmin();
    let profileName = resolveUserDisplayName(user);
    let preferredPlan =
      typeof user.user_metadata?.preferred_plan === 'string' &&
      VALID_PLANS.has(user.user_metadata.preferred_plan)
        ? user.user_metadata.preferred_plan
        : 'premium';
    let avatarUrl: string | null =
      typeof user.user_metadata?.avatar_url === 'string' && user.user_metadata.avatar_url.trim()
        ? user.user_metadata.avatar_url.trim()
        : null;

    if (supabase) {
      try {
        const {data: profile} = await supabase
          .from('profiles')
          .select('full_name, preferred_plan, avatar_url, created_at')
          .eq('id', user.id)
          .maybeSingle();

        if (profile?.full_name) profileName = profile.full_name;
        if (profile?.preferred_plan && VALID_PLANS.has(profile.preferred_plan)) {
          preferredPlan = profile.preferred_plan;
        }
        if (typeof profile?.avatar_url === 'string' && profile.avatar_url.trim()) {
          avatarUrl = profile.avatar_url.trim();
        }
      } catch {
        // Fallback cleanly to user metadata (also covers DBs without avatar_url column yet)
      }
    }

    res.json({
      ok: true,
      account: {
        id: user.id,
        email: user.email ?? '',
        fullName: profileName,
        preferredPlan,
        avatarUrl,
        emailVerified: Boolean(user.email_confirmed_at),
        emailVerifiedAt: user.email_confirmed_at,
        createdAt: user.created_at,
      },
    });
  });

  router.patch('/account/profile', async (req: Request, res: Response) => {
    if (!enforceRateLimit(req, res, 'account:update', {windowMs: 15 * 60_000, maxAttempts: 25})) {
      return;
    }

    const authResult = await verifySupabaseBearerToken(req.headers.authorization);
    if (!authResult.user) {
      res.status(authResult.error === 'NOT_CONFIGURED' ? 503 : 401).json({
        error: authResult.error ?? 'UNAUTHORIZED',
      });
      return;
    }

    const user = authResult.user;
    if (!user.email_confirmed_at) {
      res.status(403).json({error: 'EMAIL_NOT_VERIFIED'});
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const fullName = body.fullName !== undefined ? validateName(body.fullName) : null;
    const preferredPlan =
      typeof body.preferredPlan === 'string' && VALID_PLANS.has(body.preferredPlan)
        ? body.preferredPlan
        : undefined;
    const avatarUrl = validateAvatarUrl(body.avatarUrl);

    if (body.fullName !== undefined && !fullName) {
      res.status(400).json({error: 'INVALID_NAME'});
      return;
    }
    if (avatarUrl === false) {
      res.status(400).json({error: 'INVALID_AVATAR'});
      return;
    }
    if (!fullName && !preferredPlan && avatarUrl === undefined) {
      res.status(400).json({error: 'NO_CHANGES'});
      return;
    }

    const supabase = getSupabaseAdmin();
    if (!supabase) {
      res.status(503).json({error: 'AUTH_NOT_CONFIGURED'});
      return;
    }

    try {
      const existingAvatar =
        typeof user.user_metadata?.avatar_url === 'string' && user.user_metadata.avatar_url.trim()
          ? user.user_metadata.avatar_url.trim()
          : null;
      const nextAvatarUrl = avatarUrl !== undefined ? avatarUrl : existingAvatar;

      const nextMeta: Record<string, unknown> = {
        ...(user.user_metadata ?? {}),
        ...(fullName ? {full_name: fullName} : {}),
        ...(preferredPlan ? {preferred_plan: preferredPlan} : {}),
        ...(avatarUrl !== undefined ? {avatar_url: avatarUrl ?? ''} : {}),
      };

      const {error: updErr} = await supabase.auth.admin.updateUserById(user.id, {
        user_metadata: nextMeta,
      });
      if (updErr) {
        res.status(500).json({error: 'PROFILE_UPDATE_FAILED'});
        return;
      }

      try {
        await supabase.from('profiles').upsert(
          {
            id: user.id,
            email: user.email ?? '',
            full_name: fullName ?? resolveUserDisplayName(user),
            preferred_plan:
              preferredPlan ??
              (typeof nextMeta.preferred_plan === 'string' ? nextMeta.preferred_plan : 'premium'),
            avatar_url: nextAvatarUrl,
            email_verified_at: user.email_confirmed_at,
          },
          {onConflict: 'id'},
        );
      } catch {
        // Ignore if schema.sql or avatar_url column not applied yet
      }

      res.json({
        ok: true,
        account: {
          id: user.id,
          email: user.email ?? '',
          fullName: fullName ?? resolveUserDisplayName(user),
          preferredPlan:
            preferredPlan ??
            (typeof nextMeta.preferred_plan === 'string' ? nextMeta.preferred_plan : 'premium'),
          avatarUrl: nextAvatarUrl,
          emailVerified: true,
        },
      });
    } catch (err) {
      console.error('Update profile error:', err instanceof Error ? err.message : 'unknown');
      res.status(500).json({error: 'PROFILE_UPDATE_FAILED'});
    }
  });

  return router;
}
