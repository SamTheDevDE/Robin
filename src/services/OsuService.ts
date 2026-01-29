import * as osu from 'osu-api-v2-js';
import Database from '../classes/Database';
import Logger from '../classes/Logger';

interface TokenRefreshData {
    access_token: string;
    refresh_token: string;
    expires_in: number;
}

export class OsuService {
    private api: osu.API;
    private clientId: number;
    private clientSecret: string;
    private redirectUri: string;
    private requestQueue: Array<() => Promise<any>> = [];
    private processing = false;
    private lastRequestTime = 0;
    private readonly minRequestInterval = 60; // 60ms between requests = ~16 requests/sec (well under 20/sec limit)

    constructor() {
        this.clientId = Number(process.env.OSU_CLIENT_ID);
        this.clientSecret = process.env.OSU_CLIENT_SECRET ?? '';
        this.redirectUri = process.env.OSU_REDIRECT_URI ?? 'http://localhost:3000/auth/osu/callback';
        
        if (!this.clientId || !this.clientSecret) {
            throw new Error('OSU_CLIENT_ID and OSU_CLIENT_SECRET must be set in environment variables');
        }

        this.api = new osu.API(this.clientId, this.clientSecret);
    }

    /**
     * Rate-limited API request wrapper
     */
    private async rateLimitedRequest<T>(requestFn: () => Promise<T>): Promise<T> {
        return new Promise((resolve, reject) => {
            this.requestQueue.push(async () => {
                try {
                    const result = await requestFn();
                    resolve(result);
                } catch (error) {
                    reject(error);
                }
            });

            this.processQueue();
        });
    }

    /**
     * Process queued requests with rate limiting
     */
    private async processQueue() {
        if (this.processing || this.requestQueue.length === 0) return;

        this.processing = true;

        while (this.requestQueue.length > 0) {
            const now = Date.now();
            const timeSinceLastRequest = now - this.lastRequestTime;

            if (timeSinceLastRequest < this.minRequestInterval) {
                await this.delay(this.minRequestInterval - timeSinceLastRequest);
            }

            const request = this.requestQueue.shift();
            if (request) {
                this.lastRequestTime = Date.now();
                await request();
            }
        }

        this.processing = false;
    }

    private delay(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Get OAuth2 authorization URL
     */
    getAuthorizationUrl(state: string): string {
        return `https://osu.ppy.sh/oauth/authorize?client_id=${this.clientId}&redirect_uri=${encodeURIComponent(this.redirectUri)}&response_type=code&scope=identify&state=${state}`;
    }

    /**
     * Exchange authorization code for access token
     */
    async exchangeCode(code: string): Promise<TokenRefreshData> {
        const response = await fetch('https://osu.ppy.sh/oauth/token', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
            },
            body: JSON.stringify({
                client_id: this.clientId,
                client_secret: this.clientSecret,
                code: code,
                grant_type: 'authorization_code',
                redirect_uri: this.redirectUri,
            }),
        });

        if (!response.ok) {
            throw new Error(`Failed to exchange code: ${response.statusText}`);
        }

        return await response.json();
    }

    /**
     * Refresh access token
     */
    async refreshToken(refreshToken: string): Promise<TokenRefreshData> {
        const response = await fetch('https://osu.ppy.sh/oauth/token', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
            },
            body: JSON.stringify({
                client_id: this.clientId,
                client_secret: this.clientSecret,
                refresh_token: refreshToken,
                grant_type: 'refresh_token',
            }),
        });

        if (!response.ok) {
            throw new Error(`Failed to refresh token: ${response.statusText}`);
        }

        return await response.json();
    }

    /**
     * Get or refresh user token automatically
     */
    async ensureValidToken(discordUserId: string): Promise<string | null> {
        const logger = Logger.getInstance();
        const db = new Database(logger).getClient()!;
        const user = await db.user.findUnique({
            where: { id: discordUserId },
        });

        if (!user || !user.osuAccessToken || !user.osuRefreshToken || !user.osuTokenExpiry) {
            return null;
        }

        // Check if token is still valid (with 5 minute buffer)
        const now = new Date();
        const expiryWithBuffer = new Date(user.osuTokenExpiry.getTime() - 5 * 60 * 1000);

        if (now < expiryWithBuffer) {
            return user.osuAccessToken;
        }

        // Token expired, refresh it
        try {
            const tokenData = await this.refreshToken(user.osuRefreshToken);
            const newExpiry = new Date(Date.now() + tokenData.expires_in * 1000);

            await db.user.update({
                where: { id: discordUserId },
                data: {
                    osuAccessToken: tokenData.access_token,
                    osuRefreshToken: tokenData.refresh_token,
                    osuTokenExpiry: newExpiry,
                },
            });

            return tokenData.access_token;
        } catch (error) {
            console.error('Failed to refresh token:', error);
            return null;
        }
    }

    /**
     * Get user profile with auto-resolution
     */
    async getUser(identifier: string | number): Promise<any> {
        // Sanitize string identifiers - remove leading @ symbols
        let sanitizedIdentifier = identifier;
        if (typeof identifier === 'string') {
            sanitizedIdentifier = identifier.trim().replace(/^@+/, '');
            if (sanitizedIdentifier !== identifier) {
                console.log(`OsuService.getUser - Sanitized identifier from "${identifier}" to "${sanitizedIdentifier}"`);
            }
        }
        
        // Convert numeric string IDs to actual numbers for the API
        let finalIdentifier: string | number = sanitizedIdentifier;
        if (typeof sanitizedIdentifier === 'string' && /^\d+$/.test(sanitizedIdentifier)) {
            finalIdentifier = parseInt(sanitizedIdentifier, 10);
            console.log(`OsuService.getUser - Converted string ID "${sanitizedIdentifier}" to numeric ${finalIdentifier}`);
        }
        
        console.log(`OsuService.getUser - About to call API with: ${finalIdentifier} (type: ${typeof finalIdentifier})`);
        
        return this.rateLimitedRequest(async () => {
            try {
                const user = await this.api.getUser(finalIdentifier);
                return user;
            } catch (error: any) {
                console.error(`Failed to get user "${finalIdentifier}":`, error.message);
                throw error;
            }
        });
    }

    /**
     * Get user by Discord ID (auto-resolution)
     */
    async getUserByDiscordId(discordUserId: string): Promise<any> {
        const logger = Logger.getInstance();
        const db = new Database(logger).getClient()!;
        const user = await db.user.findUnique({
            where: { id: discordUserId },
        });

        if (!user || !user.osuId) {
            return null;
        }

        return this.getUser(user.osuId);
    }

    /**
     * Get user's recent scores
     */
    async getRecentScores(
        userId: string | number,
        options: { limit?: number; includeFails?: boolean; mode?: string } = {}
    ): Promise<any[]> {
        const { limit = 5, includeFails = true, mode = 'osu' } = options;
        
        // Convert mode string to numeric
        const modeMap: { [key: string]: number } = {
            'osu': 0,
            'taiko': 1,
            'fruits': 2,
            'catch': 2,
            'mania': 3
        };
        const numericMode = modeMap[mode.toLowerCase()] ?? 0;
        
        // Ensure userId is numeric
        const numericUserId = typeof userId === 'string' ? parseInt(userId, 10) : userId;
        console.log(`getRecentScores - userId: ${numericUserId} (${typeof numericUserId}), limit: ${limit}, mode: ${mode} (${numericMode})`);

        return this.rateLimitedRequest(async () => {
            try {
                const type = includeFails ? 'recent' : 'recent';
                const scores = await (this.api as any).getUserScores(numericUserId, type, { limit, mode: numericMode });
                return scores ?? [];
            } catch (error: any) {
                console.error(`getRecentScores error:`, error.message);
                throw error;
            }
        });
    }

    /**
     * Get user's top scores
     */
    async getTopScores(
        userId: string | number,
        options: { limit?: number; mode?: string } = {}
    ): Promise<any[]> {
        const { limit = 100, mode = 'osu' } = options;
        
        // Convert mode string to numeric
        const modeMap: { [key: string]: number } = {
            'osu': 0,
            'taiko': 1,
            'fruits': 2,
            'catch': 2,
            'mania': 3
        };
        const numericMode = modeMap[mode.toLowerCase()] ?? 0;
        
        // Ensure userId is numeric
        const numericUserId = typeof userId === 'string' ? parseInt(userId, 10) : userId;
        console.log(`getTopScores - userId: ${numericUserId} (${typeof numericUserId}), limit: ${limit}, mode: ${mode} (${numericMode})`);

        return this.rateLimitedRequest(async () => {
            try {
                const scores = await (this.api as any).getUserScores(numericUserId, 'best', { limit, mode: numericMode });
                return scores ?? [];
            } catch (error: any) {
                console.error(`getTopScores error:`, error.message);
                throw error;
            }
        });
    }

    /**
     * Get beatmap data
     */
    async getBeatmap(beatmapId: string | number): Promise<any> {
        return this.rateLimitedRequest(async () => {
            return await (this.api as any).getBeatmap(beatmapId);
        });
    }

    /**
     * Get beatmapset data
     */
    async getBeatmapset(beatmapsetId: string | number): Promise<any> {
        return this.rateLimitedRequest(async () => {
            return await (this.api as any).getBeatmapset(beatmapsetId);
        });
    }

    /**
     * Search beatmaps
     */
    async searchBeatmaps(query: string, options: any = {}): Promise<any> {
        return this.rateLimitedRequest(async () => {
            return await (this.api as any).searchBeatmapsets(query, options);
        });
    }

    /**
     * Get user medals/achievements
     */
    async getUserMedals(userId: string | number): Promise<any[]> {
        return this.rateLimitedRequest(async () => {
            const user = await this.api.getUser(userId);
            return (user as any).user_achievements ?? [];
        });
    }

    /**
     * Format mods array to string
     */
    formatMods(mods: any[]): string {
        if (!Array.isArray(mods) || mods.length === 0) return 'NoMod';
        return mods.map((m: any) => (typeof m === 'string' ? m : m.acronym ?? String(m))).join('');
    }

    /**
     * Check if score is FC (Full Combo)
     */
    isFullCombo(score: any, beatmap: any): boolean {
        const scoreCombo = score.max_combo ?? score.maxcombo ?? 0;
        const mapCombo = beatmap.max_combo ?? beatmap.maxcombo ?? 0;
        return scoreCombo >= mapCombo;
    }

    /**
     * Format PP value
     */
    formatPP(pp: number | undefined): string {
        if (pp === undefined || pp === null) return 'N/A';
        return `${Math.round(pp)}pp`;
    }

    /**
     * Format accuracy
     */
    formatAccuracy(accuracy: number | undefined): string {
        if (accuracy === undefined || accuracy === null) return 'N/A';
        return `${accuracy.toFixed(2)}%`;
    }

    /**
     * Get rank emoji
     */
    getRankEmoji(rank: string): string {
        const emojis: { [key: string]: string } = {
            'XH': '🥇', // Silver SS
            'X': '🥇',  // SS
            'SH': '🥈', // Silver S
            'S': '🥈',  // S
            'A': '🥉',
            'B': '📗',
            'C': '📘',
            'D': '📙',
            'F': '❌'
        };
        return emojis[rank] ?? '❓';
    }

    /**
     * Calculate PP gain from new score
     */
    calculatePPGain(oldPP: number, newPP: number): number {
        return Math.round((newPP - oldPP) * 100) / 100;
    }
}

export default new OsuService();
