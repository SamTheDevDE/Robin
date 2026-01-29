import { ButtonBuilder, ButtonStyle, Colors, ContainerBuilder, MessageFlags, SlashCommandBuilder } from "discord.js";
import { ExtendedSlashCommandBuilder, SlashCommand } from "../../structures/SlashCommand";
import { SlashCommandExecuteOptions } from "../../types/command";
import osuService from "../../services/OsuService";
import Database from "../../classes/Database";
import Logger from "../../classes/Logger";

export default class LeaderboardCommand extends SlashCommand {
    constructor() {
        const data = new ExtendedSlashCommandBuilder()
            .setName('leaderboard')
            .setDescription('View server osu! leaderboard')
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
            )
            .addIntegerOption(option =>
                option
                    .setName('page')
                    .setDescription('Page number')
                    .setRequired(false)
                    .setMinValue(1)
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

        if (!interaction.guild) {
            const container = new ContainerBuilder()
                .setAccentColor(Colors.Red)
                .addTextDisplayComponents(td => td.setContent(
                    `❌ **Server Only**\n\n` +
                    `This command can only be used in a server!`
                ));

            return interaction.reply({
                components: [container],
                flags: MessageFlags.IsComponentsV2,
                ephemeral: true
            });
        }

        await interaction.deferReply();

        try {
            const mode = interaction.options.getString('mode') ?? 'osu';
            const page = interaction.options.getInteger('page') ?? 1;
            const perPage = 10;

            // Get all guild members with linked osu accounts
            const guildMembers = await db.guildMember.findMany({
                where: {
                    guildId: interaction.guild.id
                },
                include: {
                    user: true
                }
            });

            // Filter users who have osu accounts linked and privacy allows
            const linkedUsers = guildMembers.filter((gm: any) => 
                gm.user.osuId
            );

            if (linkedUsers.length === 0) {
                const container = new ContainerBuilder()
                    .setAccentColor(Colors.Orange)
                    .addTextDisplayComponents(td => td.setContent(
                        `📊 **No Linked Users**\n\n` +
                        `No server members have linked their osu! accounts yet.\n` +
                        `Use \`/link\` to link your account and appear on the leaderboard!`
                    ));

                return interaction.editReply({
                    components: [container],
                    flags: MessageFlags.IsComponentsV2
                });
            }

            // Fetch osu data for all linked users
            const leaderboardData: any[] = [];
            for (const gm of linkedUsers) {
                try {
                    const osuUser = await osuService.getUser(gm.user.osuId!);
                    if (osuUser && osuUser.statistics) {
                        const displayName: string = osuUser.username as string;

                        leaderboardData.push({
                            discordId: gm.userId,
                            username: displayName,
                            pp: osuUser.statistics.pp ?? 0,
                            globalRank: osuUser.statistics.global_rank ?? osuUser.statistics.rank?.global ?? 999999,
                            accuracy: osuUser.statistics.hit_accuracy ?? osuUser.statistics.accuracy ?? 0,
                            playCount: osuUser.statistics.play_count ?? osuUser.statistics.playcount ?? 0,
                            countryCode: osuUser.country?.code ?? ''
                        });
                    }
                } catch (error) {
                    console.error(`Failed to fetch osu data for user ${gm.user.osuId}:`, error);
                }
            }

            // Sort by PP
            leaderboardData.sort((a, b) => b.pp - a.pp);

            // Pagination
            const totalPages = Math.ceil(leaderboardData.length / perPage);
            const currentPage = Math.min(page, totalPages);
            const startIdx = (currentPage - 1) * perPage;
            const endIdx = Math.min(startIdx + perPage, leaderboardData.length);
            const pageData = leaderboardData.slice(startIdx, endIdx);

            // Build leaderboard text
            let leaderboardText = '';
            for (let i = 0; i < pageData.length; i++) {
                const rank = startIdx + i + 1;
                const player = pageData[i];
                
                const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `**${rank}.**`;
                const highlight = player.discordId === interaction.user.id ? ' ← **You**' : '';
                
                leaderboardText += `${medal} ${player.countryCode} **${player.username}**${highlight}\n`;
                leaderboardText += `   ${player.pp.toLocaleString()}pp • #${player.globalRank.toLocaleString()} • ${player.accuracy.toFixed(2)}%\n\n`;
            }

            // Navigation buttons
            const prevBtn = new ButtonBuilder()
                .setCustomId(`leaderboard_${mode}_${currentPage - 1}`)
                .setLabel('◀ Previous')
                .setStyle(ButtonStyle.Primary)
                .setDisabled(currentPage === 1);

            const nextBtn = new ButtonBuilder()
                .setCustomId(`leaderboard_${mode}_${currentPage + 1}`)
                .setLabel('Next ▶')
                .setStyle(ButtonStyle.Primary)
                .setDisabled(currentPage === totalPages);

            const modeEmoji: { [key: string]: string } = {
                'osu': '🎯',
                'taiko': '🥁',
                'fruits': '🍎',
                'mania': '🎹'
            };

            const container = new ContainerBuilder()
                .setAccentColor(Colors.Gold)
                .addTextDisplayComponents(td => td.setContent(
                    `${modeEmoji[mode]} **Server Leaderboard** - ${mode}\n` +
                    `${interaction.guild!.name}\n\n` +
                    leaderboardText +
                    `*Page ${currentPage} of ${totalPages} • ${leaderboardData.length} total players*`
                ))
                .addActionRowComponents(row => row.setComponents(prevBtn, nextBtn));

            return interaction.editReply({
                components: [container],
                flags: MessageFlags.IsComponentsV2
            });

        } catch (error: any) {
            console.error('Leaderboard command error:', error);

            const container = new ContainerBuilder()
                .setAccentColor(Colors.Red)
                .addTextDisplayComponents(td => td.setContent(
                    `❌ **Error**\n\n` +
                    `Failed to load leaderboard. Please try again later.\n` +
                    `${error.message ?? 'Unknown error'}`
                ));

            return interaction.editReply({
                components: [container],
                flags: MessageFlags.IsComponentsV2
            });
        }
    }
}
