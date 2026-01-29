import { Request, Response } from 'express';
import Logger from '../../classes/Logger';

const logger = new Logger('RecentPlaysController');

interface OsuScore {
    id: number;
    user_id: number;
    beatmap_id: number;
    beatmap: {
        id: number;
        title: string;
        artist: string;
        url: string;
        difficulty_rating: number;
    };
    score: number;
    maxcombo: number;
    mods: string[];
    accuracy: number;
    rank: string; // SS, S, A, B, C, D, F
    pp: number;
    created_at: string;
    mode: string;
}

export async function getRecentPlays(req: Request, res: Response) {
    try {
        const { userId, limit = 10 } = req.query;

        if (!userId || typeof userId !== 'string') {
            return res.status(400).json({ error: 'User ID is required' });
        }

        const limitNum = Math.min(parseInt(limit as string) || 10, 50);

        // TODO: Implement osu! API call to fetch recent scores
        const recentScores: OsuScore[] = [
            {
                id: 1,
                user_id: parseInt(userId),
                beatmap_id: 1,
                beatmap: {
                    id: 1,
                    title: 'Example Beatmap',
                    artist: 'Example Artist',
                    url: 'https://osu.ppy.sh/b/1',
                    difficulty_rating: 5.5
                },
                score: 1000000,
                maxcombo: 500,
                mods: [],
                accuracy: 98.5,
                rank: 'S',
                pp: 100,
                created_at: new Date().toISOString(),
                mode: 'osu'
            }
        ];

        res.json({
            success: true,
            data: recentScores.slice(0, limitNum)
        });
    } catch (error) {
        logger.error('Error fetching recent plays:', error);
        res.status(500).json({ error: 'Failed to fetch recent plays' });
    }
}

export async function getTopPlays(req: Request, res: Response) {
    try {
        const { userId, limit = 10 } = req.query;

        if (!userId || typeof userId !== 'string') {
            return res.status(400).json({ error: 'User ID is required' });
        }

        const limitNum = Math.min(parseInt(limit as string) || 10, 100);

        // TODO: Implement osu! API call to fetch top scores
        const topScores: OsuScore[] = [];

        res.json({
            success: true,
            data: topScores.slice(0, limitNum)
        });
    } catch (error) {
        logger.error('Error fetching top plays:', error);
        res.status(500).json({ error: 'Failed to fetch top plays' });
    }
}
