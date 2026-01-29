import { Client, Colors, ContainerBuilder, MessageFlags, TextChannel } from "discord.js";
import osuService from "./OsuService";
import Database from "../classes/Database";
import Logger from "../classes/Logger";

interface NotificationData {
    userId: string;
    type: 'fc' | 'ss' | 'top_play' | 'rank_milestone' | 'medal';
    title: string;
    description: string;
    color: number;
    url?: string;
    score?: any; // Add score data for embeds
    mode?: string; // Add mode for embeds
}

export class NotificationService {
    private client: Client;
    private db: Database;
    private logger: Logger;
    private isRunning = false;
    private checkInterval = 5 * 60 * 1000; // 5 minutes
    private intervalId?: NodeJS.Timeout;

    constructor(client: Client, db: Database, logger: Logger) {
        this.client = client;
        this.db = db;
        this.logger = logger;
    }

    /**
     * Start the notification service
     */
    start() {
        if (this.isRunning) {
            this.logger.info('Notification service is already running');
            return;
        }

        this.isRunning = true;
        this.logger.info('Starting osu! notification service');

        // Initial check
        this.checkAllUsers().catch(err => 
            this.logger.error('Error in initial notification check:', err)
        );

        // Set up interval
        this.intervalId = setInterval(() => {
            this.checkAllUsers().catch(err => 
                this.logger.error('Error in notification check:', err)
            );
        }, this.checkInterval);
    }

    /**
     * Stop the notification service
     */
    stop() {
        if (!this.isRunning) return;

        this.isRunning = false;
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = undefined;
        }

        this.logger.info('Stopped osu! notification service');
    }

    /**
     * Check all linked users for new scores/achievements
     */
    private async checkAllUsers() {
        this.logger.debug('Checking for osu! notifications...');

        const linkedUsers = await this.db.getClient()!.user.findMany({
            where: {
                osuId: { not: null }
            },
            include: {
                settings: true
            }
        });

        for (const user of linkedUsers) {
            if (!user.osuId || !user.settings) continue;

            try {
                await this.checkUserScores(user);
                await this.checkUserMedals(user);
                await this.checkUserRank(user);
            } catch (error) {
                this.logger.error(`Error checking user ${user.id}:`, error);
            }

            // Small delay to avoid rate limiting
            await this.delay(100);
        }
    }

    /**
     * Check for new FC/SS/top plays
     */
    private async checkUserScores(user: any) {
        if (!user.settings.notifyFC && !user.settings.notifyTopPlay) {
            this.logger.debug(`Skipping score check for ${user.id} - notifications disabled`);
            return;
        }

        try {
            this.logger.debug(`Checking scores for user ${user.id} (osuId: ${user.osuId})`);
            const mode = user.settings.preferredMode ?? 'osu';
            const recentScores = await osuService.getRecentScores(user.osuId, { 
                limit: 50, 
                includeFails: false,
                mode 
            });

            this.logger.debug(`Got ${recentScores.length} recent scores for ${user.id}`);

            for (const score of recentScores) {
                // Check if already tracked
                const existing = await this.db.getClient()!.trackedScore.findUnique({
                    where: { osuScoreId: score.id.toString() }
                });

                if (existing) {
                    this.logger.debug(`Score ${score.id} already tracked`);
                    continue;
                }

                this.logger.info(`Found NEW score for ${user.id}: ${score.beatmapset?.title} [${score.rank}]`);

                // Check for FC
                const beatmap = score.beatmap ?? {};
                const isFC = beatmap.max_combo && score.max_combo >= beatmap.max_combo;
                const isSS = score.rank === 'X' || score.rank === 'XH';

                // Parse date - handle multiple possible field names
                let playedAt = new Date();
                if (score.created_at) {
                    const parsed = new Date(score.created_at);
                    if (!isNaN(parsed.getTime())) {
                        playedAt = parsed;
                    }
                } else if (score.ended_at) {
                    const parsed = new Date(score.ended_at);
                    if (!isNaN(parsed.getTime())) {
                        playedAt = parsed;
                    }
                }

                console.log(`Tracking score: osuScoreId=${score.id}, playedAt=${playedAt}, created_at=${score.created_at}`);

                // Save to database
                await this.db.getClient()!.trackedScore.create({
                    data: {
                        userId: user.id,
                        osuScoreId: score.id.toString(),
                        beatmapId: score.beatmap?.id?.toString() ?? '0',
                        pp: score.pp ?? 0,
                        rank: score.rank ?? 'F',
                        accuracy: score.accuracy ? score.accuracy * 100 : 0,
                        combo: score.max_combo ?? 0,
                        mods: score.mods?.map((m: any) => m.acronym ?? String(m)) ?? [],
                        mode,
                        isFC,
                        playedAt
                    }
                });

                // Send notifications based on rank/achievement
                if (isSS) {
                    // SS/SSH notification
                    this.logger.info(`Sending SS notification for ${user.id}`);
                    await this.sendNotification(user, {
                        userId: user.id,
                        type: 'ss',
                        title: '🌟 Perfect Score!',
                        description: `**${score.beatmapset?.artist} - ${score.beatmapset?.title}** [${score.beatmap?.version}]\n` +
                            `${osuService.formatPP(score.pp)} • ${score.max_combo}x`,
                        color: Colors.Purple,
                        url: `https://osu.ppy.sh/scores/${mode}/${score.id}`,
                        score,
                        mode
                    });
                } else if (user.settings.notifyFC && isFC) {
                    // FC notification
                    this.logger.info(`Sending FC notification for ${user.id}`);
                    await this.sendNotification(user, {
                        userId: user.id,
                        type: 'fc',
                        title: '⭐ Full Combo!',
                        description: `**${score.beatmapset?.artist} - ${score.beatmapset?.title}** [${score.beatmap?.version}]\n` +
                            `${osuService.formatPP(score.pp)} • ${osuService.formatAccuracy(score.accuracy ? score.accuracy * 100 : 0)} • ${score.max_combo}x`,
                        color: Colors.Gold,
                        url: `https://osu.ppy.sh/scores/${mode}/${score.id}`,
                        score,
                        mode
                    });
                } else if (score.rank === 'S' || score.rank === 'SH') {
                    // S rank notification
                    this.logger.info(`Sending S rank notification for ${user.id}`);
                    await this.sendNotification(user, {
                        userId: user.id,
                        type: 'top_play',
                        title: '✨ Great Play!',
                        description: `**${score.beatmapset?.artist} - ${score.beatmapset?.title}** [${score.beatmap?.version}]\n` +
                            `${osuService.formatPP(score.pp)} • ${osuService.formatAccuracy(score.accuracy ? score.accuracy * 100 : 0)} • ${score.max_combo}x`,
                        color: Colors.Blue,
                        url: `https://osu.ppy.sh/scores/${mode}/${score.id}`,
                        score,
                        mode
                    });
                }
            }
        } catch (error: any) {
            this.logger.error(`Error checking scores for ${user.id}:`, error);
        }
    }


    /**
     * Check for new medals
     */
    private async checkUserMedals(user: any) {
        if (!user.settings.notifyMedals) return;

        try {
            const medals = await osuService.getUserMedals(user.osuId);
            
            for (const medal of medals) {
                const existing = await this.db.getClient()!.achievement.findUnique({
                    where: {
                        userId_medalId: {
                            userId: user.id,
                            medalId: medal.achievement_id?.toString() ?? medal.id?.toString() ?? '0'
                        }
                    }
                });

                if (!existing) {
                    // New medal unlocked
                    await this.db.getClient()!.achievement.create({
                        data: {
                            userId: user.id,
                            medalId: medal.achievement_id?.toString() ?? medal.id?.toString() ?? '0',
                            medalName: medal.name ?? 'Unknown Medal',
                            unlockedAt: new Date(medal.achieved_at)
                        }
                    });

                    await this.sendNotification(user, {
                        userId: user.id,
                        type: 'medal',
                        title: '🏅 Medal Unlocked!',
                        description: `**${medal.name}**\n${medal.description ?? ''}`,
                        color: Colors.Orange
                    });
                }
            }
        } catch (error) {
            // Medals endpoint might not be available for all users
            this.logger.debug(`Could not fetch medals for user ${user.id}`);
        }
    }

    /**
     * Check for rank milestones
     */
    private async checkUserRank(user: any) {
        if (!user.settings.notifyRank) return;

        const mode = user.settings.preferredMode ?? 'osu';
        const osuUser = await osuService.getUser(user.osuId);
        const currentRank = osuUser.statistics?.global_rank ?? osuUser.statistics?.rank?.global;

        if (!currentRank) return;

        // Check for milestone ranks
        const milestones = [1000, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000];
        
        for (const milestone of milestones) {
            if (currentRank <= milestone) {
                // Check if we've already notified for this milestone
                // (You might want to add a separate table for milestone tracking)
                
                await this.sendNotification(user, {
                    userId: user.id,
                    type: 'rank_milestone',
                    title: `🎉 Rank Milestone Reached!`,
                    description: `You've reached **#${currentRank.toLocaleString()}** global rank!\n` +
                        `Keep up the great work!`,
                    color: Colors.Blue,
                    url: `https://osu.ppy.sh/users/${user.osuId}`
                });

                break; // Only notify for the first milestone achieved
            }
        }
    }

    /**
     * Send notification to user
     */
    private async sendNotification(user: any, data: NotificationData) {
        const logger = Logger.getInstance();
        const db = new Database(logger).getClient()!;
        
        this.logger.info(`Sending ${data.type} notification for user ${user.id}`);
        
        // First, try to find guilds from database
        let guildMembers = await db.guildMember.findMany({
            where: { userId: user.id },
            include: { guild: true }
        });

        this.logger.debug(`Found ${guildMembers.length} guilds in database for user ${user.id}`);
        
        // If no guild members found, check Discord directly
        if (guildMembers.length === 0) {
            this.logger.info(`No database guild members found, checking Discord directly`);
            const discordGuilds = this.client.guilds.cache.filter(g => 
                g.members.cache.has(user.id)
            );
            this.logger.info(`User is in ${discordGuilds.size} Discord guilds`);
            
            // Create notification guild records from Discord
            for (const [guildId, guild] of discordGuilds) {
                const existingGuildMember = await db.guildMember.findUnique({
                    where: {
                        userId_guildId: {
                            userId: user.id,
                            guildId: guildId
                        }
                    }
                });
                
                if (!existingGuildMember) {
                    try {
                        await db.guildMember.create({
                            data: {
                                userId: user.id,
                                guildId: guildId
                            }
                        });
                        this.logger.debug(`Created guild member record for user ${user.id} in guild ${guildId}`);
                    } catch (error) {
                        this.logger.debug(`Failed to create guild member record:`, error);
                    }
                }
            }
            
            // Refetch guild members
            guildMembers = await db.guildMember.findMany({
                where: { userId: user.id },
                include: { guild: true }
            });
        }

        let notificationSent = false;

        // Send to each guild's notification channel
        for (const guildMember of guildMembers) {
            const guild = this.client.guilds.cache.get(guildMember.guild.id);
            if (!guild) {
                this.logger.debug(`Guild ${guildMember.guild.id} not in cache`);
                continue;
            }

            // Get the notification channel - check settings or use default
            let notificationChannelId = guildMember.guild.notificationChannelId;
            
            // If no channel set, try to find #osu or #notifications
            if (!notificationChannelId) {
                const channels = guild.channels.cache;
                const osuChannel = channels.find(c => c.name === 'osu' && c.isTextBased());
                const notifChannel = channels.find(c => c.name === 'notifications' && c.isTextBased());
                notificationChannelId = osuChannel?.id || notifChannel?.id || null;
                this.logger.debug(`Auto-detected notification channel: ${notificationChannelId}`);
            }

            if (!notificationChannelId) {
                this.logger.debug(`No notification channel found for guild ${guildMember.guild.id}`);
                continue;
            }

            try {
                const channel = await this.client.channels.fetch(notificationChannelId) as TextChannel;
                if (channel && channel.isTextBased()) {
                    // Create embed with map and play details
                    const embed = this.createNotificationEmbed(user, data);
                    await channel.send({ embeds: [embed] });
                    this.logger.info(`Sent notification to channel ${notificationChannelId}`);
                    notificationSent = true;
                }
            } catch (error) {
                this.logger.error(`Failed to send notification to channel ${notificationChannelId}:`, error);
            }
        }

        // Fallback: Send DM if no guild channel available
        if (!notificationSent) {
            try {
                this.logger.info(`No guild channels available for user ${user.id}, attempting DM`);
                const dmUser = await this.client.users.fetch(user.id);
                const embed = this.createNotificationEmbed(user, data);
                await dmUser.send({ embeds: [embed] });
                this.logger.info(`Sent DM notification to user ${user.id}`);
            } catch (error) {
                this.logger.error(`Failed to send DM to user ${user.id}:`, error);
            }
        }
    }

    /**
     * Create notification embed with map and play details
     */
    private createNotificationEmbed(user: any, data: NotificationData): any {
        const username = user.osuUsername || user.username || 'Unknown';
        const score = data.score;
        
        if (!score) {
            // Fallback for non-score notifications
            return {
                color: data.color,
                title: data.title,
                description: data.description,
                url: data.url,
                timestamp: new Date().toISOString()
            };
        }

        // Get rank emoji
        const rankEmoji = osuService.getRankEmoji(score.rank);
        
        // Format mods
        const mods = score.mods?.map((m: any) => m.acronym ?? String(m)).join('') || 'None';
        
        // Map info
        const artist = score.beatmapset?.artist || 'Unknown';
        const title = score.beatmapset?.title || 'Unknown';
        const version = score.beatmap?.version || 'Unknown';
        const mapper = score.beatmapset?.creator || 'Unknown';
        
        // Play stats
        const pp = osuService.formatPP(score.pp);
        const accuracy = osuService.formatAccuracy(score.accuracy ? score.accuracy * 100 : 0);
        const combo = `${score.max_combo}x`;
        const stars = score.beatmap?.difficulty_rating ? `${score.beatmap.difficulty_rating.toFixed(2)}★` : 'N/A';
        
        // Create embed
        return {
            color: data.color,
            author: {
                name: `${username} ${data.title}`,
                url: `https://osu.ppy.sh/users/${user.osuId}`,
                icon_url: `https://a.ppy.sh/${user.osuId}`
            },
            title: `${artist} - ${title} [${version}]`,
            url: data.url,
            thumbnail: {
                url: score.beatmapset?.covers?.list || score.beatmapset?.covers?.card || `https://assets.ppy.sh/beatmaps/${score.beatmapset?.id}/covers/list.jpg`
            },
            fields: [
                {
                    name: '📊 Performance',
                    value: `${rankEmoji} **${pp}** • ${accuracy} • ${combo}`,
                    inline: true
                },
                {
                    name: '🎵 Map Info',
                    value: `${stars} • Mapper: ${mapper}`,
                    inline: true
                },
                {
                    name: '🎮 Mods',
                    value: `+${mods}`,
                    inline: true
                }
            ],
            timestamp: new Date().toISOString(),
            footer: {
                text: `osu!${data.mode || 'standard'}`
            }
        };
    }

    /**
     * Format notification message for server channel (deprecated - now using embeds)
     */
    private formatServerNotification(user: any, data: NotificationData): string {
        const username = user.osuUsername || user.username || 'Unknown';
        
        switch (data.type) {
            case 'fc':
                return `✅ **${username}** just FC'd a map!`;
            case 'ss':
                return `⭐ **${username}** just got an SS!`;
            case 'top_play':
                return `🏆 **${username}** got a new top play!`;
            case 'rank_milestone':
                return `🎉 **${username}** reached a rank milestone!`;
            default:
                return `🎵 **${username}** just played!`;
        }
    }

    private delay(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}
