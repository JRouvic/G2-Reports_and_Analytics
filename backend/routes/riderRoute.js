import * as riderController from '../controllers/riderController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import express from 'express';

const riderRoute = express.Router();

// admin only
riderRoute.get('/',                 requireAuth, requireRole('a'), riderController.getAll);
riderRoute.get('/free',             requireAuth, requireRole('a'), riderController.getFree);
riderRoute.post('/',                requireAuth, requireRole('a'), riderController.create);
riderRoute.put('/:id',              requireAuth, requireRole('a'), riderController.update);
riderRoute.patch('/:id/resign',     requireAuth, requireRole('a'), riderController.resign);
riderRoute.patch('/:id/reactivate', requireAuth, requireRole('a'), riderController.reactivate);

export default riderRoute;
