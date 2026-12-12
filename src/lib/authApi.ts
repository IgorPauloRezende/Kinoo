import type {Language} from '../i18n';

const RAW_API_BASE = (
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_TMDB_PROXY_URL ||
  ''
)
  .trim()
  .replace(/\/+$/, '');

function buildUrl(path: string): string {
  return RAW_API_BASE ? `${RAW_API_BASE}${path}` : path;
}

export interface AuthBackendStatus {
  ok: boolean;
  supabaseConfigured: boolean;
  supabaseServerConfigured: boolean;
  supabaseClientConfigured: boolean;
  resendConfigured: boolean;
  authReady: boolean;
}

export interface MemberAccount {
  id: string;
  email: string;
  fullName: string;
  preferredPlan: 'ads' | 'standard' | 'premium';
  avatarUrl?: string | null;
  emailVerified: boolean;
  emailVerifiedAt?: string | null;
  createdAt?: string | null;
}

export interface ApiResult<T> {
  ok: boolean;
  status: number;
  data?: T;
  error?: string;
  retryAfterSeconds?: number;
  remainingAttempts?: number;
}

async function requestJson<T>(
  path: string,
  options: RequestInit = {},
): Promise<ApiResult<T>> {
  if (
    !RAW_API_BASE &&
    typeof window !== 'undefined' &&
    window.location.hostname.endsWith('.github.io')
  ) {
    return {
      ok: false,
      status: 503,
      error: 'API_BASE_MISSING',
    };
  }

  try {
    const res = await fetch(buildUrl(path), {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers ?? {}),
      },
    });

    const contentType = res.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      return {
        ok: false,
        status: res.status || 503,
        error: 'BACKEND_UNAVAILABLE',
      };
    }

    const payload = (await res.json()) as Record<string, unknown>;
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: typeof payload.error === 'string' ? payload.error : 'REQUEST_FAILED',
        retryAfterSeconds:
          typeof payload.retryAfterSeconds === 'number' ? payload.retryAfterSeconds : undefined,
        remainingAttempts:
          typeof payload.remainingAttempts === 'number' ? payload.remainingAttempts : undefined,
      };
    }

    return {
      ok: true,
      status: res.status,
      data: payload as T,
    };
  } catch {
    return {
      ok: false,
      status: 0,
      error: 'CONNECTION_ERROR',
    };
  }
}

export function fetchAuthStatus(): Promise<ApiResult<AuthBackendStatus>> {
  return requestJson<AuthBackendStatus>('/api/auth/status', {method: 'GET'});
}

export function registerAccount(params: {
  name: string;
  email: string;
  password: string;
  plan?: 'ads' | 'standard' | 'premium';
  avatarUrl?: string;
  locale: Language;
}): Promise<
  ApiResult<{
    ok: boolean;
    verificationRequired: boolean;
    email: string;
    emailSent: boolean;
    emailError?: string;
    expiresInMinutes: number;
    otpExpiresInMinutes: number;
  }>
> {
  return requestJson('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export function resendConfirmationEmail(params: {
  email: string;
  locale: Language;
}): Promise<ApiResult<{ok: boolean; emailSent: boolean; emailError?: string}>> {
  return requestJson('/api/auth/resend-confirmation', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export function sendVerificationOtp(params: {
  email: string;
  locale: Language;
}): Promise<
  ApiResult<{
    ok: boolean;
    emailSent: boolean;
    emailError?: string;
    expiresInMinutes?: number;
    maxAttempts?: number;
  }>
> {
  return requestJson('/api/auth/send-otp', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export function verifyOtpCodeRequest(params: {
  email: string;
  code: string;
  locale: Language;
}): Promise<ApiResult<{ok: boolean; verified: boolean; email: string}>> {
  return requestJson('/api/auth/verify-otp', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export function confirmEmailToken(params: {
  token: string;
  locale: Language;
}): Promise<ApiResult<{ok: boolean; verified: boolean; email: string}>> {
  return requestJson('/api/auth/confirm-email', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export function requestPasswordReset(params: {
  email: string;
  locale: Language;
}): Promise<ApiResult<{ok: boolean; expiresInMinutes?: number}>> {
  return requestJson('/api/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export function validateResetTokenRequest(
  token: string,
): Promise<ApiResult<{valid: boolean}>> {
  return requestJson('/api/auth/validate-reset-token', {
    method: 'POST',
    body: JSON.stringify({token}),
  });
}

export function resetPasswordRequest(params: {
  token: string;
  password: string;
}): Promise<ApiResult<{ok: boolean}>> {
  return requestJson('/api/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export function sendWelcomeEmailAuthenticated(params: {
  accessToken: string;
  locale: Language;
}): Promise<ApiResult<{ok: boolean; sent: boolean}>> {
  return requestJson('/api/auth/welcome', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.accessToken}`,
    },
    body: JSON.stringify({locale: params.locale}),
  });
}

export function fetchProtectedAccount(
  accessToken: string,
): Promise<ApiResult<{ok: boolean; account: MemberAccount}>> {
  return requestJson('/api/account/me', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
}

export function updateProtectedAccount(params: {
  accessToken: string;
  fullName?: string;
  preferredPlan?: 'ads' | 'standard' | 'premium';
  avatarUrl?: string | null;
}): Promise<ApiResult<{ok: boolean; account: MemberAccount}>> {
  return requestJson('/api/account/profile', {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${params.accessToken}`,
    },
    body: JSON.stringify({
      ...(params.fullName !== undefined ? {fullName: params.fullName} : {}),
      ...(params.preferredPlan !== undefined ? {preferredPlan: params.preferredPlan} : {}),
      ...(params.avatarUrl !== undefined ? {avatarUrl: params.avatarUrl} : {}),
    }),
  });
}
