import { Router } from 'express';
import { getGuildSettings, updateGuildSettings } from '../controllers/settingsController';

const router = Router();

// GET /api/settings - Get guild settings
router.get('/', getGuildSettings);

// PUT /api/settings - Update guild settings
router.put('/', updateGuildSettings);

export default router;
