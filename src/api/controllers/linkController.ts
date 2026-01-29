import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import Logger from '../../classes/Logger';
import Database from '../../classes/Database';

const logger = new Logger('LinkController');
const prisma = new Database(logger).getClient();

if (!prisma) {
    throw new Error('Failed to initialize database client');
}

export async function linkAccount(req: Request, res: Response) {
    try {
        const { discordId, osuId, osuUsername } = req.body;

        if (!discordId || !osuId || !osuUsername) {
            return res.status(400).json({ error: 'Discord ID, osu! ID, and osu! username are required' });
        }

        // TODO: Validate osu! account exists and fetch user data

        // Update or create user
        const user = await prisma?.user.upsert({
            where: { id: discordId },
            update: {
                osuId: osuId,
                osuUsername: osuUsername,
                linkedAt: new Date()
            },
            create: {
                id: discordId,
                username: discordId,
                osuId: osuId,
                osuUsername: osuUsername,
                linkedAt: new Date()
            }
        });

        res.json({
            success: true,
            message: 'Account linked successfully',
            data: {
                discordId: user?.id,
                osuUsername: user?.osuUsername
            }
        });
    } catch (error) {
        logger.error('Error linking account:', error);
        res.status(500).json({ error: 'Failed to link account' });
    }
}

export async function unlinkAccount(req: Request, res: Response) {
    try {
        const { discordId } = req.body;

        if (!discordId) {
            return res.status(400).json({ error: 'Discord ID is required' });
        }

        const user = await prisma?.user.update({
            where: { id: discordId },
            data: {
                osuId: null,
                osuUsername: null,
                osuAccessToken: null,
                osuRefreshToken: null
            }
        });

        res.json({
            success: true,
            message: 'Account unlinked successfully'
        });
    } catch (error) {
        logger.error('Error unlinking account:', error);
        res.status(500).json({ error: 'Failed to unlink account' });
    }
}

export async function getLinkedAccount(req: Request, res: Response) {
    try {
        const { discordId } = req.query;

        if (!discordId || typeof discordId !== 'string') {
            return res.status(400).json({ error: 'Discord ID is required' });
        }

        const user = await prisma?.user.findUnique({
            where: { id: discordId },
            select: {
                id: true,
                osuId: true,
                osuUsername: true,
                linkedAt: true
            }
        });

        if (!user || !user.osuId) {
            return res.status(404).json({ error: 'No linked account found' });
        }

        res.json({
            success: true,
            data: user
        });
    } catch (error) {
        logger.error('Error fetching linked account:', error);
        res.status(500).json({ error: 'Failed to fetch linked account' });
    }
}
