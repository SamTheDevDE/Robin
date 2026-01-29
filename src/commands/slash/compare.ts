import { Colors, ContainerBuilder, MessageFlags, SlashCommandBuilder } from "discord.js";
import { ExtendedSlashCommandBuilder, SlashCommand } from "../../structures/SlashCommand";
import { SlashCommandExecuteOptions } from "../../types/command";
import osuService from "../../services/OsuService";
import Database from "../../classes/Database";
import Logger from "../../classes/Logger";

export default class CompareCommand extends SlashCommand {
    constructor() {
        const data = new ExtendedSlashCommandBuilder()
            .setName('compare')
            .setDescription('Compare two osu! players head-to-head')
            .addStringOption(option =>
                option
                    .setName('user2')
                    .setDescription('Second player to compare against')
                    .setRequired(true)
            )
            .addStringOption(option =>
                option
                    .setName('user1')
                    .setDescription('First player (uses your account if not specified)')
                    .setRequired(false)
            )
            .addStringOption(option =>
                option
                    .setName('mode')
                    .setDescription('Game mode')
                    .setRequired(false)
                    .addChoices(
                        { name: 'osu!', value: 'osu' },
                        { name: 'osu!taiko', value: 'taiko' },
                        { name: 'osu!catch', value: 'fruits' },
                        { name: 'osu!mania', value: 'mania' }
                    )
            );

        super(data as ExtendedSlashCommandBuilder, {
            category: "osu",
            cooldown: 5,
            ownerOnly: false,
            permissions: { user: [], bot: [] }
        });
    }

    async execute(options: SlashCommandExecuteOptions): Promise<any> {
        const interaction = options.interaction;
        const logger = Logger.getInstance();
        const db = new Database(logger).getClient()!;

        await interaction.deferReply();

        try {
            const user1Input = interaction.options.getString('user1');
            const user2Input = interaction.options.getString('user2')!;
            const mode = interaction.options.getString('mode') ?? 'osu';

            let user1: any;
            let user2: any;

            // Auto-resolve user1 if not specified
            if (!user1Input) {
                const linkedUser = await db.user.findUnique({
                    where: { id: interaction.user.id }
                });

                if (!linkedUser || !linkedUser.osuId) {
                    const container = new ContainerBuilder()
                        .setAccentColor(Colors.Red)
                        .addTextDisplayComponents(td => td.setContent(
                            `❌ **No Linked Account**\n\n` +
                            `You haven't linked your osu! account yet!\n` +
                            `Use \`/link\` to link your account, or specify both users with \`/compare <user1> <user2>\``
                        ));

                    return interaction.editReply({
                        components: [container],
                        flags: MessageFlags.IsComponentsV2
                    });
                }

                user1 = await osuService.getUser(linkedUser.osuId);
            } else {
                const sanitizedUser1 = user1Input.trim().replace(/^@+/, '');
                console.log(`Compare command - User1 input: "${user1Input}", Sanitized: "${sanitizedUser1}"`);
                user1 = await osuService.getUser(sanitizedUser1);
            }

            const sanitizedUser2 = user2Input.trim().replace(/^@+/, '');
            console.log(`Compare command - User2 input: "${user2Input}", Sanitized: "${sanitizedUser2}"`);
            user2 = await osuService.getUser(sanitizedUser2);

            if (!user1 || !user2) {
                const container = new ContainerBuilder()
                    .setAccentColor(Colors.Red)
                    .addTextDisplayComponents(td => td.setContent(
                        `❌ **User Not Found**\n\n` +
                        `Could not find one or both users. Please check the usernames and try again.`
                    ));

                return interaction.editReply({
                    components: [container],
                    flags: MessageFlags.IsComponentsV2
                });
            }

            // Extract stats
            const stats1 = user1.statistics ?? {};
            const stats2 = user2.statistics ?? {};

            const comparison = {
                pp: {
                    user1: stats1.pp ?? 0,
                    user2: stats2.pp ?? 0
                },
                globalRank: {
                    user1: stats1.global_rank ?? stats1.rank?.global ?? 999999,
                    user2: stats2.global_rank ?? stats2.rank?.global ?? 999999
                },
                countryRank: {
                    user1: stats1.country_rank ?? stats1.rank?.country ?? 999999,
                    user2: stats2.country_rank ?? stats2.rank?.country ?? 999999
                },
                accuracy: {
                    user1: stats1.hit_accuracy ?? stats1.accuracy ?? 0,
                    user2: stats2.hit_accuracy ?? stats2.accuracy ?? 0
                },
                playCount: {
                    user1: stats1.play_count ?? stats1.playcount ?? 0,
                    user2: stats2.play_count ?? stats2.playcount ?? 0
                },
                level: {
                    user1: stats1.level?.current ?? (typeof stats1.level === 'number' ? Math.floor(stats1.level) : 0),
                    user2: stats2.level?.current ?? (typeof stats2.level === 'number' ? Math.floor(stats2.level) : 0)
                },
                rankedScore: {
                    user1: stats1.ranked_score ?? 0,
                    user2: stats2.ranked_score ?? 0
                },
                ss: {
                    user1: stats1.grade_counts?.ss ?? 0,
                    user2: stats2.grade_counts?.ss ?? 0
                },
                s: {
                    user1: stats1.grade_counts?.s ?? 0,
                    user2: stats2.grade_counts?.s ?? 0
                }
            };

            // Determine winners for each category
            const getWinner = (val1: number, val2: number, lowerIsBetter = false): string => {
                if (val1 === val2) return '🟰';
                if (lowerIsBetter) {
                    return val1 < val2 ? '🏆' : '❌';
                }
                return val1 > val2 ? '🏆' : '❌';
            };

            const ppDiff = Math.abs(comparison.pp.user1 - comparison.pp.user2);
            const rankDiff = Math.abs(comparison.globalRank.user1 - comparison.globalRank.user2);
            const accDiff = Math.abs(comparison.accuracy.user1 - comparison.accuracy.user2);

            const modeEmoji: { [key: string]: string } = {
                'osu': '🎯',
                'taiko': '🥁',
                'fruits': '🍎',
                'mania': '🎹'
            };

            const container = new ContainerBuilder()
                .setAccentColor(Colors.Gold)
                .addTextDisplayComponents(td => td.setContent(
                    `${modeEmoji[mode]} **Head-to-Head Comparison**\n\n` +
                    `**${user1.username}** vs **${user2.username}**\n\n` +
                    
                    `**Performance Points**\n` +
                    `${getWinner(comparison.pp.user1, comparison.pp.user2)} ${comparison.pp.user1.toLocaleString()}pp | ` +
                    `${comparison.pp.user2.toLocaleString()}pp ${getWinner(comparison.pp.user2, comparison.pp.user1)}\n` +
                    `Difference: ${ppDiff.toLocaleString()}pp\n\n` +
                    
                    `**Global Rank**\n` +
                    `${getWinner(comparison.globalRank.user1, comparison.globalRank.user2, true)} #${comparison.globalRank.user1.toLocaleString()} | ` +
                    `#${comparison.globalRank.user2.toLocaleString()} ${getWinner(comparison.globalRank.user2, comparison.globalRank.user1, true)}\n` +
                    `Difference: ${rankDiff.toLocaleString()} ranks\n\n` +
                    
                    `**Accuracy**\n` +
                    `${getWinner(comparison.accuracy.user1, comparison.accuracy.user2)} ${comparison.accuracy.user1.toFixed(2)}% | ` +
                    `${comparison.accuracy.user2.toFixed(2)}% ${getWinner(comparison.accuracy.user2, comparison.accuracy.user1)}\n` +
                    `Difference: ${accDiff.toFixed(2)}%\n\n` +
                    
                    `**Play Count**\n` +
                    `${getWinner(comparison.playCount.user1, comparison.playCount.user2)} ${comparison.playCount.user1.toLocaleString()} | ` +
                    `${comparison.playCount.user2.toLocaleString()} ${getWinner(comparison.playCount.user2, comparison.playCount.user1)}\n\n` +
                    
                    `**Level**\n` +
                    `${getWinner(comparison.level.user1, comparison.level.user2)} ${comparison.level.user1} | ` +
                    `${comparison.level.user2} ${getWinner(comparison.level.user2, comparison.level.user1)}\n\n` +
                    
                    `**Perfect Scores**\n` +
                    `${getWinner(comparison.ss.user1, comparison.ss.user2)} SS: ${comparison.ss.user1} • S: ${comparison.s.user1}\n` +
                    `${getWinner(comparison.ss.user2, comparison.ss.user1)} SS: ${comparison.ss.user2} • S: ${comparison.s.user2}\n\n` +
                    
                    `*${this.determineOverallWinner(comparison, user1.username, user2.username)}*`
                ));

            return interaction.editReply({
                components: [container],
                flags: MessageFlags.IsComponentsV2
            });

        } catch (error: any) {
            console.error('Compare command error:', error);

            const container = new ContainerBuilder()
                .setAccentColor(Colors.Red)
                .addTextDisplayComponents(td => td.setContent(
                    `❌ **Error**\n\n` +
                    `Failed to compare players. Please try again later.\n` +
                    `${error.message ?? 'Unknown error'}`
                ));

            return interaction.editReply({
                components: [container],
                flags: MessageFlags.IsComponentsV2
            });
        }
    }

    private determineOverallWinner(comparison: any, user1Name: string, user2Name: string): string {
        let user1Wins = 0;
        let user2Wins = 0;

        // Count wins for each category
        if (comparison.pp.user1 > comparison.pp.user2) user1Wins++;
        else if (comparison.pp.user2 > comparison.pp.user1) user2Wins++;

        if (comparison.globalRank.user1 < comparison.globalRank.user2) user1Wins++;
        else if (comparison.globalRank.user2 < comparison.globalRank.user1) user2Wins++;

        if (comparison.accuracy.user1 > comparison.accuracy.user2) user1Wins++;
        else if (comparison.accuracy.user2 > comparison.accuracy.user1) user2Wins++;

        if (comparison.playCount.user1 > comparison.playCount.user2) user1Wins++;
        else if (comparison.playCount.user2 > comparison.playCount.user1) user2Wins++;

        if (user1Wins > user2Wins) {
            return `🏆 ${user1Name} leads in ${user1Wins} out of 4 key metrics!`;
        } else if (user2Wins > user1Wins) {
            return `🏆 ${user2Name} leads in ${user2Wins} out of 4 key metrics!`;
        } else {
            return `🤝 It's a tie! Both players are evenly matched!`;
        }
    }
}
