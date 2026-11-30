import * as orderController from '../controllers/orderController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import express from 'express';

const orderRoute = express.Router();

// admin only
orderRoute.get('/',                 requireAuth, requireRole('a'), orderController.getAll);
orderRoute.patch('/:id/accept',      requireAuth, requireRole('a'), orderController.accept);
orderRoute.patch('/:id/decline',     requireAuth, requireRole('a'), orderController.decline);
orderRoute.patch('/:id/assign',      requireAuth, requireRole('a'), orderController.assign);

// customer only
orderRoute.post('/',                requireAuth, requireRole('c'), orderController.place);

// customer or rider
orderRoute.get('/mine',             requireAuth, requireRole('c', 'r'), orderController.getMine);

// rider only
orderRoute.patch('/:id/cash',       requireAuth, requireRole('r'), orderController.cashCollected);
orderRoute.patch('/:id/proof',      requireAuth, requireRole('r'), orderController.uploadProof);
orderRoute.patch('/:id/deliver',    requireAuth, requireRole('r'), orderController.deliver);

export default orderRoute;
