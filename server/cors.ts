import type {NextFunction, Request, Response} from 'express';

const DEFAULT_FRONTEND_ORIGIN = 'https://igorpaulorezende.github.io';

export function resolvePublicAppUrl(req: Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured && /^https?:\/\//i.test(configured) && !configured.includes('MY_APP_URL')) {
    return configured.replace(/\/+$/, '');
  }
  const protoHeader = req.headers['x-forwarded-proto'];
  const proto =
    typeof protoHeader === 'string' ? protoHeader.split(',')[0].trim() : req.protocol || 'http';
  const hostHeader = req.headers['x-forwarded-host'] || req.headers.host;
  const host = typeof hostHeader === 'string' ? hostHeader.split(',')[0].trim() : 'localhost:3000';
  return `${proto}://${host}`.replace(/\/+$/, '');
}

export function getAllowedCorsOrigins(req: Request): Set<string> {
  const allowed = new Set<string>([DEFAULT_FRONTEND_ORIGIN]);

  const configuredCors = (process.env.CORS_ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);

  for (const rawOrigin of configuredCors) {
    try {
      allowed.add(new URL(rawOrigin).origin);
    } catch {
      // Ignore malformed entries
    }
  }

  const appUrl = resolvePublicAppUrl(req);
  try {
    allowed.add(new URL(appUrl).origin);
  } catch {
    // Ignore invalid APP_URL
  }

  const hostHeader = req.headers['x-forwarded-host'] || req.headers.host;
  const host = typeof hostHeader === 'string' ? hostHeader.split(',')[0].trim() : '';
  if (host) {
    allowed.add(`https://${host}`);
    allowed.add(`http://${host}`);
  }

  if (process.env.NODE_ENV !== 'production') {
    allowed.add('http://localhost:3000');
    allowed.add('http://127.0.0.1:3000');
  }

  return allowed;
}

export function apiCorsMiddleware(req: Request, res: Response, next: NextFunction): void {
  const requestOrigin = req.headers.origin;
  const isTmdbPublicRoute = req.path === '/tmdb' || req.path.startsWith('/tmdb/');

  if (requestOrigin) {
    const allowedOrigins = getAllowedCorsOrigins(req);

    if (allowedOrigins.has(requestOrigin)) {
      res.setHeader('Access-Control-Allow-Origin', requestOrigin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, PUT, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Max-Age', '86400');
    } else if (isTmdbPublicRoute) {
      // Public read-only catalog proxy can answer GET/OPTIONS from public mirrors without credentials
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    } else {
      // Auth, health, and protected account routes never accept wildcard or disallowed origins
      res.status(403).json({error: 'ORIGIN_NOT_ALLOWED'});
      return;
    }
  }

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  next();
}
