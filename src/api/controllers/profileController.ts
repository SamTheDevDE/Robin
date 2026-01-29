import { Request, Response } from 'express';
import Logger from '../../classes/Logger';

const logger = new Logger('ProfileController');

interface OsuUserProfile {
    user_id: number;
    username: string;
    playcount: number;
    playtime: number;
    global_rank: number;
    country_rank: number;
    pp: number;
    accuracy: number;
    level: number;
    avatar_url: string;
    country: { code: string; name: string };
}

export async function getProfile(req: Request, res: Response) {
    try {
        const { userId } = req.query;

        if (!userId || typeof userId !== 'string') {
            return res.status(400).json({ error: 'User ID is required' });
        }

        // TODO: Implement osu! API call to fetch user profile
        // This will be integrated with the osu! API service
        const profile: OsuUserProfile = {
            user_id: parseInt(userId),
            username: 'Example User',
            playcount: 10000,
            playtime: 500000,
            global_rank: 5000,
            country_rank: 500,
            pp: 5000,
            accuracy: 94.5,
            level: 100,
            avatar_url: 'https://a.ppy.sh/1',
            country: { code: 'US', name: 'United States' }
        };

        res.json({
            success: true,
            data: profile
        });
    } catch (error) {
        logger.error('Error fetching profile:', error);
        res.status(500).json({ error: 'Failed to fetch profile' });
    }
}

export async function compareUsers(req: Request, res: Response) {
    try {
        const { userId1, userId2 } = req.query;

        if (!userId1 || !userId2 || typeof userId1 !== 'string' || typeof userId2 !== 'string') {
            return res.status(400).json({ error: 'Both user IDs are required' });
        }

        // TODO: Implement comparison logic
        res.json({
            success: true,
            message: 'User comparison feature coming soon'
        });
    } catch (error) {
        logger.error('Error comparing users:', error);
        res.status(500).json({ error: 'Failed to compare users' });
    }
}
