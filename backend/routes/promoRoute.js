import * as promoController from '../controllers/promoController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import express from 'express';

const promoRoute = express.Router();

// any authenticated user (needed for checkout)
promoRoute.get('/',          requireAuth,               promoController.getAll);
promoRoute.post('/validate', requireAuth,               promoController.validate);

// admin only
promoRoute.post('/',         requireAuth, requireRole('a'), promoController.create);
promoRoute.patch('/:code',   requireAuth, requireRole('a'), promoController.toggle);
promoRoute.delete('/:code',  requireAuth, requireRole('a'), promoController.remove);

export default promoRoute;
