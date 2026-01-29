import { Router } from 'express';
import {
    getGuildNotifications,
    updateNotificationTemplate,
    testNotificationTemplate
} from '../controllers/notificationController';

const router = Router();

// GET /api/notifications - Get all notification templates for guild
router.get('/', getGuildNotifications);

// PUT /api/notifications/:eventType - Update notification template
router.put('/:eventType', updateNotificationTemplate);

// POST /api/notifications/:eventType/test - Test notification template
router.post('/:eventType/test', testNotificationTemplate);

export default router;
