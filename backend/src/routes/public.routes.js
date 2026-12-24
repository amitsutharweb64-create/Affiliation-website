import { Router } from 'express';
import * as c from '../controllers/public.controller.js';
import { contactLimit, eventLimit, publicLimit } from '../middleware/rateLimit.js';
import { body } from '../middleware/validate.js';
import { schemas } from '../validators/index.js';

const router = Router();
router.post('/cron/:job', publicLimit, c.cron);
router.post('/events', eventLimit, body(schemas.event), c.event);
router.post('/contact', contactLimit, body(schemas.contact), c.contact);

router.use(publicLimit);
router.get('/home', c.home);
router.get('/navigation', c.navigation);
router.get('/products', c.products);
router.get('/products/:slug', c.product);
router.get('/search/suggest', c.suggestions);
router.get('/compare', c.compare);
router.get('/deals', c.deals);
router.get('/categories/:slug', c.category);
router.get('/brands', c.brands);
router.get('/brands/:slug', c.brand);
router.get('/blogs', c.blogs);
router.get('/blogs/:slug', c.blog);
router.get('/pages/:slug', c.page);
router.get('/sitemap', c.sitemap);
export default router;
