import { ButtonInteraction, ButtonBuilder, ButtonStyle, Colors, ContainerBuilder, MessageFlags } from "discord.js";
import osuService from "../../services/OsuService";
import Database from '../../classes/Database';
import Logger from '../../classes/Logger';

export default async function execute(interaction: ButtonInteraction) {
    const [, mode, pageStr] = interaction.customId.split('_');
    const page = parseInt(pageStr);

    await interaction.deferUpdate();

    const logger = Logger.getInstance();
    const db = new Database(logger).getClient()!;
    const perPage = 10;

    try {
        // Get all guild members with linked osu accounts
        const guildMembers = await db.guildMember.findMany({
            where: {
                guildId: interaction.guild!.id
            },
            include: {
                user: {
                    include: {
                        settings: true
                    }
                }
            }
        });

        // Filter users who have osu accounts linked
        const linkedUsers = guildMembers.filter((gm: any) => 
            gm.user.osuId && 
            (!gm.user.settings || gm.user.settings.showProfile !== false)
        );

        // Fetch osu data for all linked users
        const leaderboardData: any[] = [];
        for (const gm of linkedUsers) {
            try {
                const osuUser = await osuService.getUser(gm.user.osuId!);
                if (osuUser && osuUser.statistics) {
                    const displayName: string = (gm.user.settings?.anonymizeData 
                        ? `User #${leaderboardData.length + 1}`
                        : osuUser.username) as string;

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

        await interaction.editReply({
            components: [container],
            flags: MessageFlags.IsComponentsV2
        });

    } catch (error) {
        console.error('Leaderboard pagination error:', error);
    }
}
