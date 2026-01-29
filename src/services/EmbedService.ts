import { EmbedBuilder, ColorResolvable } from 'discord.js';

/**
 * EmbedService provides consistent, professional embed generation
 * with customizable colors, templates, and responsive formatting
 */
export class EmbedService {
    private defaultColor: ColorResolvable;

    constructor(defaultColor: ColorResolvable = '#4052D9') {
        this.defaultColor = defaultColor;
    }

    /**
     * Create a professional profile embed
     */
    createProfileEmbed(data: {
        username: string;
        avatarUrl: string;
        globalRank: number;
        countryRank: number;
        pp: number;
        accuracy: number;
        playtime: number;
        playcount: number;
        country: string;
        countryCode: string;
        level: number;
        color?: ColorResolvable;
    }): EmbedBuilder {
        const embed = new EmbedBuilder()
            .setColor(data.color || this.defaultColor)
            .setTitle(`${data.username}'s osu! Profile`)
            .setThumbnail(data.avatarUrl)
            .setURL(`https://osu.ppy.sh/u/${data.username}`)
            .addFields(
                {
                    name: '🌍 Ranking',
                    value: `Global: #${data.globalRank.toLocaleString()}\n${data.countryCode} #${data.countryRank.toLocaleString()}`,
                    inline: true
                },
                {
                    name: '⭐ Performance',
                    value: `${data.pp.toLocaleString()}pp\n${data.accuracy.toFixed(2)}% avg`,
                    inline: true
                },
                {
                    name: '🎮 Stats',
                    value: `Lv. ${data.level}\n${data.playtime.toLocaleString()} hours\n${data.playcount.toLocaleString()} plays`,
                    inline: true
                }
            )
            .setFooter({
                text: `${data.country} • Profile data from osu!`,
                iconURL: `https://flagcdn.com/w40/${data.countryCode.toLowerCase()}.png`
            })
            .setTimestamp();

        return embed;
    }

    /**
     * Create a recent play embed
     */
    createRecentPlayEmbed(data: {
        username: string;
        beatmapTitle: string;
        beatmapUrl: string;
        coverUrl: string;
        score: number;
        maxCombo: number;
        accuracy: number;
        pp: number;
        rank: string;
        mods: string[];
        difficulty: number;
        isFC: boolean;
        timestamp: Date;
        color?: ColorResolvable;
    }): EmbedBuilder {
        const gradeEmoji = this.getGradeEmoji(data.rank);
        const modsText = data.mods.length > 0 ? `+${data.mods.join('')}` : 'NM';

        const embed = new EmbedBuilder()
            .setColor(data.color || this.defaultColor)
            .setTitle(`${gradeEmoji} Recent Play by ${data.username}`)
            .setDescription(
                `[${data.beatmapTitle}](${data.beatmapUrl})\n⭐ ${data.difficulty.toFixed(2)}`
            )
            .setThumbnail(data.coverUrl)
            .addFields(
                {
                    name: '📊 Score',
                    value: `${data.score.toLocaleString()} ${data.isFC ? '✓ FC' : ''}`,
                    inline: true
                },
                {
                    name: '🎯 Accuracy',
                    value: `${data.accuracy.toFixed(2)}%`,
                    inline: true
                },
                {
                    name: '⚡ Performance',
                    value: `${data.pp.toFixed(0)}pp`,
                    inline: true
                },
                {
                    name: '🎪 Combo',
                    value: `${data.maxCombo.toLocaleString()}x`,
                    inline: true
                },
                {
                    name: '🔧 Mods',
                    value: modsText,
                    inline: true
                },
                {
                    name: '​',
                    value: '​',
                    inline: true
                }
            )
            .setFooter({ text: `Played at ${data.timestamp.toLocaleString()}` })
            .setTimestamp();

        return embed;
    }

    /**
     * Create a beatmap info embed
     */
    createBeatmapEmbed(data: {
        title: string;
        artist: string;
        mapper: string;
        beatmapUrl: string;
        coverUrl: string;
        difficulty: string;
        difficultyRating: number;
        bpm: number;
        length: number;
        drainLength: number;
        cs: number;
        ar: number;
        od: number;
        hp: number;
        maxCombo: number;
        color?: ColorResolvable;
    }): EmbedBuilder {
        const minutes = Math.floor(data.length / 60);
        const seconds = data.length % 60;
        const drainMinutes = Math.floor(data.drainLength / 60);
        const drainSeconds = data.drainLength % 60;

        const embed = new EmbedBuilder()
            .setColor(data.color || this.defaultColor)
            .setTitle(`${data.title}`)
            .setDescription(`by ${data.mapper}`)
            .setThumbnail(data.coverUrl)
            .setURL(data.beatmapUrl)
            .addFields(
                {
                    name: '🎵 Song',
                    value: `${data.artist}`,
                    inline: true
                },
                {
                    name: '🎭 Difficulty',
                    value: `${data.difficulty}\n⭐ ${data.difficultyRating.toFixed(2)}`,
                    inline: true
                },
                {
                    name: '⏱️ Length',
                    value: `${minutes}:${seconds.toString().padStart(2, '0')}\n(${drainMinutes}:${drainSeconds.toString().padStart(2, '0')} drain)`,
                    inline: true
                },
                {
                    name: '🎹 Mapping Stats',
                    value: `CS: ${data.cs}\nAR: ${data.ar}\nOD: ${data.od}\nHP: ${data.hp}`,
                    inline: true
                },
                {
                    name: '♪ BPM',
                    value: `${data.bpm.toFixed(0)}`,
                    inline: true
                },
                {
                    name: '🎪 Max Combo',
                    value: `${data.maxCombo}x`,
                    inline: true
                }
            )
            .setFooter({ text: 'Beatmap data from osu!' })
            .setTimestamp();

        return embed;
    }

    /**
     * Create a score comparison embed
     */
    createScoreComparisonEmbed(data: {
        beatmapTitle: string;
        beatmapUrl: string;
        scores: Array<{
            username: string;
            score: number;
            accuracy: number;
            pp: number;
            maxCombo: number;
            mods: string[];
            rank: string;
        }>;
        color?: ColorResolvable;
    }): EmbedBuilder {
        const embed = new EmbedBuilder()
            .setColor(data.color || this.defaultColor)
            .setTitle(`Score Comparison`)
            .setDescription(`[${data.beatmapTitle}](${data.beatmapUrl})`)
            .addFields(
                ...data.scores.map((score, index) => ({
                    name: `${index + 1}. ${score.username} ${this.getGradeEmoji(score.rank)}`,
                    value:
                        `Score: ${score.score.toLocaleString()}\n` +
                        `Accuracy: ${score.accuracy.toFixed(2)}%\n` +
                        `PP: ${score.pp.toFixed(0)}\n` +
                        `Combo: ${score.maxCombo}x`,
                    inline: true
                }))
            )
            .setFooter({ text: 'Scores comparison' })
            .setTimestamp();

        return embed;
    }

    /**
     * Create a notification embed
     */
    createNotificationEmbed(data: {
        eventType: string;
        playerName: string;
        beatmapTitle: string;
        beatmapUrl: string;
        pp?: number;
        accuracy?: number;
        grade?: string;
        customFields?: Array<{ name: string; value: string; inline?: boolean }>;
        color?: ColorResolvable;
    }): EmbedBuilder {
        const titleMap: Record<string, string> = {
            FC: '💯 Full Combo!',
            SS: '⭐ Amazing SS!',
            RANK_UP: '📈 Rank Up!',
            MEDAL: '🏅 New Medal!',
            NEW_SCORE: '📝 New Score!',
            TOP_PLAY: '👑 Top Play!'
        };

        const embed = new EmbedBuilder()
            .setColor(data.color || this.defaultColor)
            .setTitle(titleMap[data.eventType] || data.eventType)
            .setDescription(`${data.playerName} on [${data.beatmapTitle}](${data.beatmapUrl})`)
            .addFields(
                ...(data.customFields || []),
                {
                    name: '​',
                    value: '​'
                }
            );

        if (data.accuracy !== undefined) {
            embed.addFields({
                name: '🎯 Accuracy',
                value: `${data.accuracy.toFixed(2)}%`,
                inline: true
            });
        }

        if (data.pp !== undefined) {
            embed.addFields({
                name: '⚡ Performance',
                value: `${data.pp.toFixed(0)}pp`,
                inline: true
            });
        }

        if (data.grade) {
            embed.addFields({
                name: '📊 Grade',
                value: data.grade,
                inline: true
            });
        }

        embed.setFooter({ text: 'Notification from o!helper' })
            .setTimestamp();

        return embed;
    }

    /**
     * Create an error embed
     */
    createErrorEmbed(message: string, details?: string): EmbedBuilder {
        const embed = new EmbedBuilder()
            .setColor('#FF0000')
            .setTitle('❌ Error')
            .setDescription(message);

        if (details) {
            embed.addFields({
                name: 'Details',
                value: details
            });
        }

        embed.setFooter({ text: 'Please try again or contact support' })
            .setTimestamp();

        return embed;
    }

    /**
     * Create a success embed
     */
    createSuccessEmbed(title: string, message: string): EmbedBuilder {
        return new EmbedBuilder()
            .setColor('#00FF00')
            .setTitle(`✅ ${title}`)
            .setDescription(message)
            .setFooter({ text: 'Success' })
            .setTimestamp();
    }

    /**
     * Create a settings embed showing guild configuration
     */
    createSettingsEmbed(data: {
        prefix: string;
        embedColor: string;
        notificationChannel?: string;
        enableNotifications: boolean;
        enableTracking: boolean;
        trackingInterval: number;
        color?: ColorResolvable;
    }): EmbedBuilder {
        const embed = new EmbedBuilder()
            .setColor(data.color || this.defaultColor)
            .setTitle('⚙️ Server Settings')
            .addFields(
                {
                    name: '📝 Prefix',
                    value: `\`${data.prefix}\``,
                    inline: true
                },
                {
                    name: '🎨 Embed Color',
                    value: data.embedColor,
                    inline: true
                },
                {
                    name: '​',
                    value: '​',
                    inline: true
                },
                {
                    name: '🔔 Notifications',
                    value: data.enableNotifications ? '✅ Enabled' : '❌ Disabled',
                    inline: true
                },
                {
                    name: '📊 Tracking',
                    value: `${data.enableTracking ? '✅' : '❌'} (${data.trackingInterval} min)`,
                    inline: true
                },
                {
                    name: 'Notification Channel',
                    value: data.notificationChannel || 'Not set',
                    inline: true
                }
            )
            .setFooter({ text: 'Use the commands to modify these settings' })
            .setTimestamp();

        return embed;
    }

    /**
     * Helper method to get emoji for letter grade
     */
    private getGradeEmoji(grade: string): string {
        const emojiMap: Record<string, string> = {
            'SS': '⭐',
            'S': '✨',
            'A': '💎',
            'B': '🔵',
            'C': '🟡',
            'D': '🔴',
            'F': '❌'
        };
        return emojiMap[grade] || '📊';
    }
}

export default EmbedService;
