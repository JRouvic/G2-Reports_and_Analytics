import * as feedbackController from '../controllers/feedbackController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import express from 'express';

const feedbackRoute = express.Router();

// admin only
feedbackRoute.get('/',  requireAuth, requireRole('a'), feedbackController.getAll);

// customer only
feedbackRoute.post('/', requireAuth, requireRole('c'), feedbackController.submit);

export default feedbackRoute;
