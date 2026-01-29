import { Router } from 'express';
import {
    getTrackedPlayers,
    addTrackedPlayer,
    removeTrackedPlayer,
    updateTrackedPlayerSettings
} from '../controllers/trackingController';

const router = Router();

// GET /api/tracking - Get all tracked players for guild
router.get('/', getTrackedPlayers);

// POST /api/tracking - Add a tracked player
router.post('/', addTrackedPlayer);

// DELETE /api/tracking/:osuUserId - Stop tracking a player
router.delete('/:osuUserId', removeTrackedPlayer);

// PUT /api/tracking/:osuUserId - Update tracked player settings
router.put('/:osuUserId', updateTrackedPlayerSettings);

export default router;
