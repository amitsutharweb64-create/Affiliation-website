import { Router } from 'express';
import * as c from '../controllers/admin.controller.js';
import { requireAdmin } from '../middleware/auth.js';
import { adminLimit, loginLimit } from '../middleware/rateLimit.js';
import { imageUpload } from '../middleware/upload.js';
import { body } from '../middleware/validate.js';
import { schemas } from '../validators/index.js';

const router = Router();
router.post('/auth/login', loginLimit, body(schemas.login), c.login);

router.use(adminLimit, requireAdmin);
router.get('/auth/me', c.me);
router.post('/auth/logout', c.logout);
router.post('/auth/password', body(schemas.password), c.password);

router.get('/dashboard', c.dashboard);
router.get('/analytics', c.analytics);

router.get('/products', c.products.list);
router.post('/products', body(schemas.product), c.products.create);
router.post('/products/status', c.setStatus);
router.get('/products/:id', c.readProduct);
router.put('/products/:id', body(schemas.product), c.products.update);
router.delete('/products/:id', c.deleteProduct);
router.delete('/listings/:id', c.detachListing);

for (const [path, controller, schema] of [
  ['categories', c.categories, schemas.category],
  ['brands', c.brands, schemas.brand],
  ['links', c.links, schemas.link],
  ['deals', c.deals, schemas.deal],
  ['banners', c.banners, schemas.banner],
  ['blogs', c.blogs, schemas.blog],
  ['rules', c.rules, schemas.rule]
]) {
  router.get(`/${path}`, controller.list);
  router.post(`/${path}`, body(schema), controller.create);
  router.get(`/${path}/:id`, controller.read);
  router.put(`/${path}/:id`, body(schema), controller.update);
  router.delete(`/${path}/:id`, controller.remove);
}
router.get('/pages', c.pages.list);
router.get('/pages/:id', c.pages.read);
router.put('/pages/:id', body(schemas.page), c.pages.update);
router.get('/messages', c.messages.list);
router.post('/messages/:id/read', c.readMessage);
router.delete('/messages/:id', c.messages.remove);

router.get('/duplicates', c.duplicates);
router.post('/duplicates/merge', body(schemas.merge), c.merge);
router.get('/reviews', c.reviews);
router.post('/reviews/:id', body(schemas.resolve), c.resolve);

router.get('/integrations', c.integrations);
router.post('/integrations/:merchant/test', c.testIntegration);
router.post('/import/preview', body(schemas.preview), c.previewImport);
router.post('/import', body(schemas.import), c.startImport);
router.post('/rules/:id/run', c.runRule);
router.post('/jobs/:job', c.runJob);
router.get('/logs', c.logs);

router.post('/images', ...imageUpload, c.uploadImage);
router.delete('/images', c.deleteImage);
export default router;
