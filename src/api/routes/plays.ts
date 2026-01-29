import { Router } from 'express';
import { getRecentPlays, getTopPlays } from '../controllers/recentPlaysController';

const router = Router();

// GET /api/plays/recent - Get recent plays for user
router.get('/recent', getRecentPlays);

// GET /api/plays/top - Get top plays for user
router.get('/top', getTopPlays);

export default router;
