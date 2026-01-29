import { Router } from 'express';
import { linkAccount, unlinkAccount, getLinkedAccount } from '../controllers/linkController';

const router = Router();

// POST /api/link - Link Discord account to osu! account
router.post('/', linkAccount);

// POST /api/link/unlink - Unlink Discord account from osu! account
router.post('/unlink', unlinkAccount);

// GET /api/link/:discordId - Get linked osu! account for Discord user
router.get('/:discordId', getLinkedAccount);

export default router;
