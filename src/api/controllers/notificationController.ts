import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import Logger from '../../classes/Logger';

const logger = new Logger('NotificationController');
const prisma = new PrismaClient();

interface NotificationTemplateData {
    eventType: string;
    messageTemplate: object;
    enabled: boolean;
    channelId?: string;
    mentionRoleId?: string;
    mentionUserId?: string;
}

export async function getGuildNotifications(req: Request, res: Response) {
    try {
        const { guildId } = req.query;

        if (!guildId || typeof guildId !== 'string') {
            return res.status(400).json({ error: 'Guild ID is required' });
        }

        const templates = await prisma.notificationTemplate.findMany({
            where: { guildId }
        });

        res.json({
            success: true,
            data: templates
        });
    } catch (error) {
        logger.error('Error fetching guild notifications:', error);
        res.status(500).json({ error: 'Failed to fetch notifications' });
    }
}

export async function updateNotificationTemplate(req: Request, res: Response) {
    try {
        const { guildId, eventType } = req.query;
        const { messageTemplate, enabled, channelId, mentionRoleId, mentionUserId }: NotificationTemplateData = req.body;

        if (!guildId || !eventType || typeof guildId !== 'string' || typeof eventType !== 'string') {
            return res.status(400).json({ error: 'Guild ID and event type are required' });
        }

        // Verify guild exists
        const guild = await prisma.guild.findUnique({
            where: { id: guildId }
        });

        if (!guild) {
            return res.status(404).json({ error: 'Guild not found' });
        }

        const template = await prisma.notificationTemplate.upsert({
            where: {
                guildId_eventType: {
                    guildId,
                    eventType
                }
            },
            update: {
                messageTemplate: JSON.stringify(messageTemplate),
                enabled,
                channelId,
                mentionRoleId,
                mentionUserId
            },
            create: {
                guildId,
                eventType,
                messageTemplate: JSON.stringify(messageTemplate),
                enabled,
                channelId,
                mentionRoleId,
                mentionUserId
            }
        });

        res.json({
            success: true,
            message: 'Notification template updated',
            data: template
        });
    } catch (error) {
        logger.error('Error updating notification template:', error);
        res.status(500).json({ error: 'Failed to update notification template' });
    }
}

export async function testNotificationTemplate(req: Request, res: Response) {
    try {
        const { guildId, eventType } = req.query;

        if (!guildId || !eventType || typeof guildId !== 'string' || typeof eventType !== 'string') {
            return res.status(400).json({ error: 'Guild ID and event type are required' });
        }

        // TODO: Implement test notification send logic
        res.json({
            success: true,
            message: 'Test notification preview generated',
            preview: {
                eventType,
                sampleData: {
                    player: 'Example Player',
                    map: 'Example Beatmap Title',
                    accuracy: 98.5,
                    pp: 150,
                    grade: 'SS'
                }
            }
        });
    } catch (error) {
        logger.error('Error testing notification template:', error);
        res.status(500).json({ error: 'Failed to test notification' });
    }
}
