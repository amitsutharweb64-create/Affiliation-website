import { timingSafeEqual } from 'node:crypto';
import { env } from '../config/env.js';

export function sameSecret(given, expected) {
  const [a, b] = [Buffer.from(String(given ?? '')), Buffer.from(String(expected ?? ''))];
  return b.length > 0 && a.length === b.length && timingSafeEqual(a, b);
}

/**
 * The website calls this API from Vercel's servers. When it proves itself with
 * PROXY_SECRET, we trust the visitor address it passes on. Nobody else can set it.
 */
export function client(req, _res, next) {
  const trusted = sameSecret(req.get('x-proxy-secret'), env.proxySecret);
  req.fromSite = trusted;
  req.clientIp = (trusted && req.get('x-client-ip')) || (trusted ? null : req.ip);
  next();
}
