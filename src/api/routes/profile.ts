import { Router } from 'express';
import { getProfile, compareUsers } from '../controllers/profileController';

const router = Router();

// GET /api/profile/:userId - Get user profile
router.get('/:userId', getProfile);

// GET /api/profile/compare - Compare multiple users
router.get('/compare', compareUsers);

export default router;
