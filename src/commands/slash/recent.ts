import { ButtonBuilder, ButtonStyle, Colors, ContainerBuilder, MessageFlags } from "discord.js";
import { SlashCommand, ExtendedSlashCommandBuilder } from "../../structures/SlashCommand";
import { SlashCommandExecuteOptions } from "../../types/command";
import osuService from "../../services/OsuService";
import Database from "../../classes/Database";
import Logger from "../../classes/Logger";

export default class RecentCommand extends SlashCommand {
    constructor() {
        const data = new ExtendedSlashCommandBuilder()
            .setName('recent')
            .setDescription('Display recent osu! plays')
            .addStringOption(option =>
                option
                    .setName('user')
                    .setDescription('osu! username or ID (uses your linked account if not specified)')
                    .setRequired(false)
            )
            .addIntegerOption(option =>
                option
                    .setName('limit')
                    .setDescription('Number of recent plays to show (1-10)')
                    .setRequired(false)
                    .setMinValue(1)
                    .setMaxValue(10)
            )
            .addBooleanOption(option =>
                option
                    .setName('include_fails')
                    .setDescription('Include failed plays')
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
            const userInput = interaction.options.getString('user');
            const limit = interaction.options.getInteger('limit') ?? 5;
            const includeFails = interaction.options.getBoolean('include_fails') ?? true;
            const mode = interaction.options.getString('mode') ?? 'osu';

            let osuUserId: string;
            let osuUsername: string;
            let isLinkedAccount = false;

            // Auto-resolution
            if (!userInput) {
                const linkedUser = await db.user.findUnique({
                    where: { id: interaction.user.id }
                });

                if (!linkedUser || !linkedUser.osuId) {
                    const container = new ContainerBuilder()
                        .setAccentColor(Colors.Red)
                        .addTextDisplayComponents(td => td.setContent(
                            `❌ **No Linked Account**\n\n` +
                            `You haven't linked your osu! account yet!\n` +
                            `Use \`/link\` to link your account, or specify a username with \`/recent <username>\``
                        ));

                    return interaction.editReply({
                        components: [container],
                        flags: MessageFlags.IsComponentsV2
                    });
                }

                osuUserId = linkedUser.osuId;
                osuUsername = linkedUser.osuUsername ?? 'Unknown';
                isLinkedAccount = true;
            } else {
                const sanitizedUsername = userInput.trim().replace(/^@+/, '');
                console.log(`Recent command - Original input: "${userInput}", Sanitized: "${sanitizedUsername}"`);
                const user = await osuService.getUser(sanitizedUsername);
                if (!user) {
                    const container = new ContainerBuilder()
                        .setAccentColor(Colors.Red)
                        .addTextDisplayComponents(td => td.setContent(
                            `❌ **User Not Found**\n\n` +
                            `Could not find osu! user: **${userInput}**`
                        ));

                    return interaction.editReply({
                        components: [container],
                        flags: MessageFlags.IsComponentsV2
                    });
                }
                osuUserId = user.id.toString();
                osuUsername = user.username;
                console.log(`Recent command - Got user from API: id=${user.id}, username=${user.username}`);
            }

            console.log(`Recent command - About to call getRecentScores with userId: "${osuUserId}"`);
            const recentScores = await osuService.getRecentScores(osuUserId, { limit, includeFails, mode });

            if (!recentScores || recentScores.length === 0) {
                const container = new ContainerBuilder()
                    .setAccentColor(Colors.Orange)
                    .addTextDisplayComponents(td => td.setContent(
                        `📊 **No Recent Plays**\n\n` +
                        `**${osuUsername}** has no recent plays in ${mode} mode.`
                    ));

                return interaction.editReply({
                    components: [container],
                    flags: MessageFlags.IsComponentsV2
                });
            }

            // Build scores display
            let scoresText = '';
            for (let i = 0; i < recentScores.length; i++) {
                const score = recentScores[i];
                const beatmap = score.beatmap ?? {};
                const beatmapset = score.beatmapset ?? beatmap.beatmapset ?? {};

                const title = beatmapset.title ?? 'Unknown';
                const artist = beatmapset.artist ?? 'Unknown';
                const version = beatmap.version ?? 'Unknown';
                
                const pp = score.pp ? `**${Math.round(score.pp)}pp**` : 'N/A';
                const accuracy = score.accuracy ? `${(score.accuracy * 100).toFixed(2)}%` : 'N/A';
                const rank = score.rank ?? 'F';
                const combo = score.max_combo ?? 0;
                const mods = osuService.formatMods(score.mods ?? []);
                
                // Check for FC/SS
                const isFC = beatmap.max_combo && score.max_combo >= beatmap.max_combo;
                const isSS = rank === 'X' || rank === 'XH';
                
                let highlights = '';
                if (isSS) highlights = ' 🌟 **SS!**';
                else if (isFC) highlights = ' ⭐ **FC!**';
                
                const rankEmoji = osuService.getRankEmoji(rank);
                
                scoresText += `**${i + 1}.** ${artist} - ${title} [${version}]\n`;
                scoresText += `   ${rankEmoji} ${pp} • ${accuracy} • ${combo}x • +${mods}${highlights}\n`;
                
                // Add timestamp
                if (score.created_at) {
                    const timestamp = Math.floor(new Date(score.created_at).getTime() / 1000);
                    scoresText += `   <t:${timestamp}:R>\n`;
                }
                scoresText += '\n';
            }

            // Get user settings for custom color
            const userSettings = await db.userSettings.findUnique({
                where: { userId: interaction.user.id }
            });
            let embedColor: number = Colors.Purple;
            if (userSettings?.embedColor) {
                try {
                    embedColor = parseInt(userSettings.embedColor.replace('#', ''), 16) as number;
                } catch { }
            }

            const profileBtn = new ButtonBuilder()
                .setLabel('View Profile')
                .setStyle(ButtonStyle.Link)
                .setURL(`https://osu.ppy.sh/users/${osuUserId}`);

            const modeEmoji: { [key: string]: string } = {
                'osu': '🎯',
                'taiko': '🥁',
                'fruits': '🍎',
                'mania': '🎹'
            };

            const container = new ContainerBuilder()
                .setAccentColor(embedColor)
                .addTextDisplayComponents(td => td.setContent(
                    `${modeEmoji[mode]} **Recent Plays** - ${osuUsername} ${isLinkedAccount ? '(Your Account)' : ''}\n\n` +
                    scoresText +
                    `*Showing ${recentScores.length} recent play${recentScores.length !== 1 ? 's' : ''}*`
                ))
                .addActionRowComponents(row => row.setComponents(profileBtn));

            return interaction.editReply({
                components: [container],
                flags: MessageFlags.IsComponentsV2
            });

        } catch (error: any) {
            console.error('Recent command error:', error);

            const container = new ContainerBuilder()
                .setAccentColor(Colors.Red)
                .addTextDisplayComponents(td => td.setContent(
                    `❌ **Error**\n\n` +
                    `Failed to fetch recent plays. Please try again later.\n` +
                    `${error.message ?? 'Unknown error'}`
                ));

            return interaction.editReply({
                components: [container],
                flags: MessageFlags.IsComponentsV2
            });
        }
    }
}
