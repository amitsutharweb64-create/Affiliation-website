import rateLimit from 'express-rate-limit';

const limiter = (minutes, limit, message) =>
  rateLimit({
    windowMs: minutes * 60_000,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    keyGenerator: (req) => req.clientIp ?? 'site',
    // Pages rendered on the website's own server carry no visitor address
    skip: (req) => req.fromSite && !req.clientIp,
    message: { error: { message } }
  });

export const publicLimit = limiter(1, 180, 'Too many requests. Wait a minute and try again');
export const eventLimit = limiter(1, 40, 'Too many requests');
export const loginLimit = limiter(15, 10, 'Too many sign-in attempts. Try again in 15 minutes');
export const contactLimit = limiter(60, 5, 'You have sent several messages already. Try again in an hour');
export const adminLimit = limiter(1, 300, 'Too many requests. Wait a minute and try again');
