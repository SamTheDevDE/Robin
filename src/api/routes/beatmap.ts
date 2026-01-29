import { Router } from 'express';
import { getBeatmapInfo, searchBeatmaps } from '../controllers/beatmapController';

const router = Router();

// GET /api/beatmap/:beatmapId - Get beatmap details
router.get('/:beatmapId', getBeatmapInfo);

// GET /api/beatmap/search - Search beatmaps
router.get('/search', searchBeatmaps);

export default router;
