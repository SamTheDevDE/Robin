import { Client } from 'discord.js';
import { PrismaClient } from '@prisma/client';
import Logger from '../classes/Logger';
import Database from '../classes/Database';
import { NotificationService } from './NotificationService';

const logger = new Logger('PlayerTrackingService');
const prisma = new Database(logger).getClient();

if (!prisma) {
    throw new Error('Failed to initialize database client');
}

/**
 * PlayerTrackingService monitors tracked players for score updates and sends notifications
 * Respects configurable intervals, performance filtering, and duplicate prevention
 */
export class PlayerTrackingService {
    private client: Client;
    private notificationService: NotificationService;
    private trackingIntervals: Map<string, NodeJS.Timeout> = new Map();

    constructor(client: Client) {
        this.client = client;
        this.notificationService = new NotificationService(client, prisma as unknown as Database, logger);
    }

    /**
     * Start tracking service for all guilds
     */
    async startTracking(): Promise<void> {
        try {
            logger.info('Starting player tracking service...');

            const guilds = await prisma?.guild.findMany({
                include: {
                    guildSettings: true,
                    trackedPlayers: true
                }
            });

            for (const guild of guilds || []) {
                if (!guild.guildSettings?.enableTracking) {
                    logger.info(`Tracking disabled for guild ${guild.id}`);
                    continue;
                }

                const interval = guild.guildSettings.trackingInterval || 10;
                this.startGuildTracking(guild.id, interval);
            }

            logger.info('Player tracking service started');
        } catch (error) {
            logger.error('Failed to start tracking service:', error);
        }
    }

    /**
     * Start tracking for a specific guild
     */
    private startGuildTracking(guildId: string, intervalMinutes: number): void {
        // Clear existing interval if any
        if (this.trackingIntervals.has(guildId)) {
            clearInterval(this.trackingIntervals.get(guildId)!);
        }

        // Run immediately
        this.checkGuildScores(guildId);

        // Schedule recurring checks
        const interval = setInterval(() => {
            this.checkGuildScores(guildId);
        }, intervalMinutes * 60 * 1000);

        this.trackingIntervals.set(guildId, interval);
        logger.info(`Tracking started for guild ${guildId} (${intervalMinutes}min interval)`);
    }

    /**
     * Check for new scores for all tracked players in a guild
     */
    private async checkGuildScores(guildId: string): Promise<void> {
        try {
            const trackedPlayers = await prisma?.trackedPlayer.findMany({
                where: {
                    guildId,
                    isActive: true
                }
            });

            for (const player of trackedPlayers || []) {
                await this.checkPlayerScores(guildId, player.osuUserId, player.osuUsername, player.id);
            }
        } catch (error) {
            logger.error(`Failed to check guild ${guildId} scores:`, error);
        }
    }

    /**
     * Check for new scores for a specific tracked player
     */
    private async checkPlayerScores(
        guildId: string,
        osuUserId: string,
        osuUsername: string,
        trackingRecordId: string
    ): Promise<void> {
        try {
            // TODO: Implement osu! API call to fetch recent scores
            // Compare against lastScoreId to find new scores
            // Apply filtering based on minPP and minAccuracy
            // Send notifications for new scores using NotificationService

            logger.debug(`Checked scores for ${osuUsername} in guild ${guildId}`);
        } catch (error) {
            logger.error(`Failed to check scores for ${osuUsername}:`, error);
        }
    }

    /**
     * Add a player to track
     */
    async addTrackedPlayer(
        guildId: string,
        osuUserId: string,
        osuUsername: string,
        discordUserId: string,
        minPP: number = 0,
        minAccuracy: number = 0
    ): Promise<boolean> {
        try {
            // Check if already tracking
            const existing = await prisma?.trackedPlayer.findUnique({
                where: {
                    guildId_osuUserId: {
                        guildId,
                        osuUserId
                    }
                }
            });

            if (existing) {
                logger.warn(`Already tracking ${osuUsername} in guild ${guildId}`);
                return false;
            }

            // Create tracking record
            await prisma?.trackedPlayer.create({
                data: {
                    guildId,
                    osuUserId,
                    osuUsername,
                    discordUserId,
                    minPP,
                    minAccuracy
                }
            });

            logger.info(`Started tracking ${osuUsername} in guild ${guildId}`);

            // Run immediate check
            await this.checkPlayerScores(guildId, osuUserId, osuUsername, osuUserId);

            return true;
        } catch (error) {
            logger.error(`Failed to add tracked player:`, error);
            return false;
        }
    }

    /**
     * Remove a tracked player
     */
    async removeTrackedPlayer(guildId: string, osuUserId: string): Promise<boolean> {
        try {
            await prisma?.trackedPlayer.updateMany({
                where: {
                    guildId,
                    osuUserId
                },
                data: {
                    isActive: false
                }
            });

            logger.info(`Stopped tracking player ${osuUserId} in guild ${guildId}`);
            return true;
        } catch (error) {
            logger.error(`Failed to remove tracked player:`, error);
            return false;
        }
    }

    /**
     * Update tracking settings for a player
     */
    async updateTrackedPlayer(
        guildId: string,
        osuUserId: string,
        updates: {
            minPP?: number;
            minAccuracy?: number;
        }
    ): Promise<boolean> {
        try {
            await prisma?.trackedPlayer.updateMany({
                where: {
                    guildId,
                    osuUserId
                },
                data: updates
            });

            logger.info(`Updated tracking settings for ${osuUserId} in guild ${guildId}`);
            return true;
        } catch (error) {
            logger.error(`Failed to update tracked player:`, error);
            return false;
        }
    }

    /**
     * Stop all tracking for a guild
     */
    stopGuildTracking(guildId: string): void {
        if (this.trackingIntervals.has(guildId)) {
            clearInterval(this.trackingIntervals.get(guildId)!);
            this.trackingIntervals.delete(guildId);
            logger.info(`Stopped tracking for guild ${guildId}`);
        }
    }

    /**
     * Stop all tracking services
     */
    stopAllTracking(): void {
        for (const [guildId, interval] of this.trackingIntervals.entries()) {
            clearInterval(interval);
        }
        this.trackingIntervals.clear();
        logger.info('All tracking services stopped');
    }

    /**
     * Get all tracked players for a guild
     */
    async getTrackedPlayers(guildId: string) {
        return prisma?.trackedPlayer.findMany({
            where: {
                guildId,
                isActive: true
            }
        });
    }

    /**
     * Restart tracking for a guild (useful when settings change)
     */
    async restartGuildTracking(guildId: string): Promise<void> {
        this.stopGuildTracking(guildId);
        
        const settings = await prisma?.guildSettings.findUnique({
            where: { guildId }
        });

        if (settings?.enableTracking) {
            const interval = settings.trackingInterval || 10;
            this.startGuildTracking(guildId, interval);
        }
    }
}

export default PlayerTrackingService;
