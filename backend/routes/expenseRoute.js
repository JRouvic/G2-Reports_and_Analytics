import * as expenseController from '../controllers/expenseController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import express from 'express';

const expenseRoute = express.Router();

// admin only
expenseRoute.get('/',       requireAuth, requireRole('a'), expenseController.getAll);
expenseRoute.post('/',      requireAuth, requireRole('a'), expenseController.create);
expenseRoute.delete('/:id', requireAuth, requireRole('a'), expenseController.remove);

export default expenseRoute;
