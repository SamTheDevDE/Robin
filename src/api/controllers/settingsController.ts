import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import Logger from '../../classes/Logger';

const logger = new Logger('SettingsController');
const prisma = new PrismaClient();

export async function getGuildSettings(req: Request, res: Response) {
    try {
        const { guildId } = req.query;

        if (!guildId || typeof guildId !== 'string') {
            return res.status(400).json({ error: 'Guild ID is required' });
        }

        let settings = await prisma.guildSettings.findUnique({
            where: { guildId }
        });

        // Create default settings if not found
        if (!settings) {
            settings = await prisma.guildSettings.create({
                data: { guildId }
            });
        }

        res.json({
            success: true,
            data: settings
        });
    } catch (error) {
        logger.error('Error fetching guild settings:', error);
        res.status(500).json({ error: 'Failed to fetch guild settings' });
    }
}

export async function updateGuildSettings(req: Request, res: Response) {
    try {
        const { guildId } = req.query;
        const { prefix, embedColor, notificationChannelId, enableNotifications, enableTracking, trackingInterval, defaultMentionRole } = req.body;

        if (!guildId || typeof guildId !== 'string') {
            return res.status(400).json({ error: 'Guild ID is required' });
        }

        // Validate prefix length
        if (prefix && prefix.length > 10) {
            return res.status(400).json({ error: 'Prefix must be 10 characters or less' });
        }

        // Validate embed color hex
        if (embedColor && !/^#[0-9A-F]{6}$/i.test(embedColor)) {
            return res.status(400).json({ error: 'Embed color must be a valid hex code (#RRGGBB)' });
        }

        // Validate tracking interval
        if (trackingInterval && (trackingInterval < 5 || trackingInterval > 60)) {
            return res.status(400).json({ error: 'Tracking interval must be between 5 and 60 minutes' });
        }

        const settings = await prisma.guildSettings.upsert({
            where: { guildId },
            update: {
                prefix,
                embedColor,
                notificationChannelId,
                enableNotifications,
                enableTracking,
                trackingInterval,
                defaultMentionRole
            },
            create: {
                guildId,
                prefix,
                embedColor,
                notificationChannelId,
                enableNotifications,
                enableTracking,
                trackingInterval,
                defaultMentionRole
            }
        });

        res.json({
            success: true,
            message: 'Guild settings updated',
            data: settings
        });
    } catch (error) {
        logger.error('Error updating guild settings:', error);
        res.status(500).json({ error: 'Failed to update guild settings' });
    }
}
