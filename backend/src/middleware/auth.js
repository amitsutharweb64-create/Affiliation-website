import { adminFromToken } from '../services/auth.service.js';
import { ApiError } from '../utils/http.js';

export const COOKIE = 'taraju_admin';

export async function requireAdmin(req, _res, next) {
  // Browsers cannot add this header from another site without permission, which blocks forged requests.
  if (!['GET', 'HEAD'].includes(req.method) && req.get('x-requested-with') !== 'taraju-admin') throw new ApiError(403, 'This request did not come from the admin panel');
  const admin = req.cookies?.[COOKIE] && (await adminFromToken(req.cookies[COOKIE]));
  if (!admin) throw new ApiError(401, 'Sign in to continue');
  req.admin = admin;
  next();
}
