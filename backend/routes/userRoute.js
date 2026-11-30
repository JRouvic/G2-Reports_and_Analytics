import * as userController from '../controllers/userController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import express from 'express';

const userRoute = express.Router();

// public
userRoute.post('/register',       userController.createAccount);
userRoute.post('/login',          userController.login);
userRoute.post('/reset-password', userController.resetPassword);

// any authenticated user
userRoute.get('/me',    requireAuth,              userController.me);
userRoute.post('/logout', requireAuth,            userController.logout);

// admin only
userRoute.get('/', requireAuth, requireRole('a'), userController.getAll);

export default userRoute;
