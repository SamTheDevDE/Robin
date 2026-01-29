import { Request, Response } from 'express';
import Logger from '../../classes/Logger';

const logger = new Logger('ScoreController');

interface ScoreComparison {
    userId: number;
    username: string;
    beatmapId: number;
    score: number;
    accuracy: number;
    pp: number;
    maxCombo: number;
    mods: string[];
    rank: string;
    timestamp: string;
}

export async function compareScores(req: Request, res: Response) {
    try {
        const { beatmapId, userIds } = req.query;

        if (!beatmapId || typeof beatmapId !== 'string') {
            return res.status(400).json({ error: 'Beatmap ID is required' });
        }

        if (!userIds || typeof userIds !== 'string') {
            return res.status(400).json({ error: 'User IDs are required (comma-separated)' });
        }

        const userIdList = userIds.split(',').map(id => parseInt(id.trim()));

        if (userIdList.length < 2) {
            return res.status(400).json({ error: 'At least 2 user IDs required for comparison' });
        }

        // TODO: Implement osu! API call to fetch scores for each user on the beatmap
        const scores: ScoreComparison[] = [];

        res.json({
            success: true,
            data: {
                beatmapId: parseInt(beatmapId),
                scores: scores
            }
        });
    } catch (error) {
        logger.error('Error comparing scores:', error);
        res.status(500).json({ error: 'Failed to compare scores' });
    }
}

export async function getUserBeatmapScore(req: Request, res: Response) {
    try {
        const { userId, beatmapId } = req.query;

        if (!userId || !beatmapId || typeof userId !== 'string' || typeof beatmapId !== 'string') {
            return res.status(400).json({ error: 'User ID and Beatmap ID are required' });
        }

        // TODO: Implement osu! API call to fetch user's best score on beatmap
        const score: ScoreComparison = {
            userId: parseInt(userId),
            username: 'Example User',
            beatmapId: parseInt(beatmapId),
            score: 1000000,
            accuracy: 98.5,
            pp: 150,
            maxCombo: 500,
            mods: [],
            rank: 'S',
            timestamp: new Date().toISOString()
        };

        res.json({
            success: true,
            data: score
        });
    } catch (error) {
        logger.error('Error fetching user beatmap score:', error);
        res.status(500).json({ error: 'Failed to fetch score' });
    }
}
