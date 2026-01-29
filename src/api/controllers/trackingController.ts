import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import Logger from '../../classes/Logger';

const logger = new Logger('TrackingController');
const prisma = new PrismaClient();

export async function getTrackedPlayers(req: Request, res: Response) {
    try {
        const { guildId } = req.query;

        if (!guildId || typeof guildId !== 'string') {
            return res.status(400).json({ error: 'Guild ID is required' });
        }

        const trackedPlayers = await prisma.trackedPlayer.findMany({
            where: {
                guildId,
                isActive: true
            }
        });

        res.json({
            success: true,
            data: trackedPlayers
        });
    } catch (error) {
        logger.error('Error fetching tracked players:', error);
        res.status(500).json({ error: 'Failed to fetch tracked players' });
    }
}

export async function addTrackedPlayer(req: Request, res: Response) {
    try {
        const { guildId, osuUserId, osuUsername, discordUserId, minPP = 0, minAccuracy = 0 } = req.body;

        if (!guildId || !osuUserId || !osuUsername || !discordUserId) {
            return res.status(400).json({
                error: 'Guild ID, osu! User ID, osu! username, and Discord User ID are required'
            });
        }

        // Check if guild exists
        const guild = await prisma.guild.findUnique({
            where: { id: guildId }
        });

        if (!guild) {
            return res.status(404).json({ error: 'Guild not found' });
        }

        // Check if already tracking
        const existing = await prisma.trackedPlayer.findUnique({
            where: {
                guildId_osuUserId: {
                    guildId,
                    osuUserId
                }
            }
        });

        if (existing) {
            return res.status(400).json({
                error: 'This player is already being tracked in this guild'
            });
        }

        const trackedPlayer = await prisma.trackedPlayer.create({
            data: {
                guildId,
                osuUserId,
                osuUsername,
                discordUserId,
                minPP,
                minAccuracy
            }
        });

        res.json({
            success: true,
            message: 'Player tracking started',
            data: trackedPlayer
        });
    } catch (error) {
        logger.error('Error adding tracked player:', error);
        res.status(500).json({ error: 'Failed to add tracked player' });
    }
}

export async function removeTrackedPlayer(req: Request, res: Response) {
    try {
        const { guildId, osuUserId } = req.body;

        if (!guildId || !osuUserId) {
            return res.status(400).json({ error: 'Guild ID and osu! User ID are required' });
        }

        const trackedPlayer = await prisma.trackedPlayer.updateMany({
            where: {
                guildId,
                osuUserId
            },
            data: {
                isActive: false
            }
        });

        res.json({
            success: true,
            message: 'Player tracking stopped'
        });
    } catch (error) {
        logger.error('Error removing tracked player:', error);
        res.status(500).json({ error: 'Failed to remove tracked player' });
    }
}

export async function updateTrackedPlayerSettings(req: Request, res: Response) {
    try {
        const { guildId, osuUserId } = req.query;
        const { minPP, minAccuracy } = req.body;

        if (!guildId || !osuUserId || typeof guildId !== 'string' || typeof osuUserId !== 'string') {
            return res.status(400).json({ error: 'Guild ID and osu! User ID are required' });
        }

        const trackedPlayer = await prisma.trackedPlayer.updateMany({
            where: {
                guildId,
                osuUserId
            },
            data: {
                minPP,
                minAccuracy
            }
        });

        res.json({
            success: true,
            message: 'Player settings updated'
        });
    } catch (error) {
        logger.error('Error updating tracked player:', error);
        res.status(500).json({ error: 'Failed to update tracked player' });
    }
}
