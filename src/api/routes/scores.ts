import { Router } from 'express';
import { compareScores, getUserBeatmapScore } from '../controllers/scoreController';

const router = Router();

// POST /api/scores/compare - Compare scores on same beatmap
router.post('/compare', compareScores);

// GET /api/scores/:userId/:beatmapId - Get user's score on beatmap
router.get('/:userId/:beatmapId', getUserBeatmapScore);

export default router;
