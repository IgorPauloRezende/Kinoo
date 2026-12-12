import type {Request, Response} from 'express';

interface RateBucket {
  count: number;
  resetAt: number;
}

export interface RateLimitConfig {
  windowMs: number;
  maxAttempts: number;
}

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
  remaining: number;
}

export class SlidingRateLimiter {
  private readonly buckets = new Map<string, RateBucket>();
  private readonly maxEntries = 5000;

  check(key: string, config: RateLimitConfig, now = Date.now()): RateLimitResult {
    const existing = this.buckets.get(key);
    if (!existing || now >= existing.resetAt) {
      if (this.buckets.size >= this.maxEntries) {
        this.pruneExpired(now);
      }
      this.buckets.set(key, {count: 1, resetAt: now + config.windowMs});
      return {
        allowed: true,
        retryAfterSeconds: Math.ceil(config.windowMs / 1000),
        remaining: Math.max(0, config.maxAttempts - 1),
      };
    }

    if (existing.count >= config.maxAttempts) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
        remaining: 0,
      };
    }

    existing.count += 1;
    return {
      allowed: true,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
      remaining: Math.max(0, config.maxAttempts - existing.count),
    };
  }

  private pruneExpired(now: number): void {
    for (const [k, bucket] of this.buckets.entries()) {
      if (now >= bucket.resetAt) {
        this.buckets.delete(k);
      }
    }
  }
}

export const authRateLimiter = new SlidingRateLimiter();
export const emailCooldownTracker = new SlidingRateLimiter();

export function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

export function enforceRateLimit(
  req: Request,
  res: Response,
  scope: string,
  config: RateLimitConfig,
  extraIdentifier?: string,
): boolean {
  const ip = getClientIp(req);
  const ipResult = authRateLimiter.check(`${scope}:ip:${ip}`, config);
  if (!ipResult.allowed) {
    res.setHeader('Retry-After', String(ipResult.retryAfterSeconds));
    res.status(429).json({
      error: 'RATE_LIMITED',
      retryAfterSeconds: ipResult.retryAfterSeconds,
    });
    return false;
  }

  if (extraIdentifier) {
    const idResult = authRateLimiter.check(
      `${scope}:id:${extraIdentifier.trim().toLowerCase()}`,
      config,
    );
    if (!idResult.allowed) {
      res.setHeader('Retry-After', String(idResult.retryAfterSeconds));
      res.status(429).json({
        error: 'RATE_LIMITED',
        retryAfterSeconds: idResult.retryAfterSeconds,
      });
      return false;
    }
  }

  return true;
}
