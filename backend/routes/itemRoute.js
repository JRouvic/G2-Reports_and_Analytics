import * as itemController from '../controllers/itemController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import express from 'express';

const itemRoute = express.Router();

// public (menu browsing)
itemRoute.get('/', itemController.getAll);

// admin only
itemRoute.post('/',      requireAuth, requireRole('a'), itemController.create);
itemRoute.put('/:id',    requireAuth, requireRole('a'), itemController.update);
itemRoute.delete('/:id', requireAuth, requireRole('a'), itemController.remove);

export default itemRoute;
