import { ButtonBuilder, ButtonStyle, Colors, ContainerBuilder, MessageFlags } from "discord.js";
import { SlashCommand, ExtendedSlashCommandBuilder } from "../../structures/SlashCommand";
import { SlashCommandExecuteOptions } from "../../types/command";
import osuService from "../../services/OsuService";
import Database from "../../classes/Database";
import Logger from "../../classes/Logger";

export default class ProfileCommand extends SlashCommand {
    constructor() {
        const data = new ExtendedSlashCommandBuilder()
            .setName('profile')
            .setDescription('Display osu! profile statistics')
            .addStringOption(option =>
                option
                    .setName('user')
                    .setDescription('osu! username or ID (uses your linked account if not specified)')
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
            const mode = interaction.options.getString('mode') ?? 'osu';

            let osuUser: any;
            let isLinkedAccount = false;

            // Auto-resolution: Use linked account if no user specified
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
                            `Use \`/link\` to link your account, or specify a username with \`/profile <username>\``
                        ));

                    return interaction.editReply({
                        components: [container],
                        flags: MessageFlags.IsComponentsV2
                    });
                }

                osuUser = await osuService.getUser(linkedUser.osuId);
                isLinkedAccount = true;
            } else {
                // Sanitize username - remove leading @ and any whitespace
                const sanitizedUsername = userInput.trim().replace(/^@+/, '');
                //console.log(`Profile command - Original input: "${userInput}", Sanitized: "${sanitizedUsername}"`);
                osuUser = await osuService.getUser(sanitizedUsername);
            }

            if (!osuUser) {
                const container = new ContainerBuilder()
                    .setAccentColor(Colors.Red)
                    .addTextDisplayComponents(td => td.setContent(
                        `❌ **User Not Found**\n\n` +
                        `Could not find osu! user: **${userInput}**\n` +
                        `Please check the username and try again.`
                    ));

                return interaction.editReply({
                    components: [container],
                    flags: MessageFlags.IsComponentsV2
                });
            }

            // Build profile display
            const stats: any = osuUser.statistics ?? {};
            const pp = stats.pp ?? stats.pp_raw ?? 0;
            const globalRank = stats.global_rank ?? stats.rank?.global ?? null;
            const countryRank = stats.country_rank ?? stats.rank?.country ?? null;
            const level = stats.level?.current ?? (typeof stats.level === 'number' ? Math.floor(stats.level) : 0);
            const levelProgress = stats.level?.progress ?? 0;
            const accuracy = stats.hit_accuracy ?? stats.accuracy ?? 0;
            const playCount = stats.play_count ?? stats.playcount ?? 0;
            const rankedScore = stats.ranked_score ?? 0;
            const totalScore = stats.total_score ?? 0;
            const maxCombo = stats.maximum_combo ?? stats.max_combo ?? 0;
            const gradeCounts = stats.grade_counts ?? {};
            const playTime = stats.play_time ?? 0;
            const playTimeHours = Math.floor(playTime / 3600);

            // Calculate level progress bar
            const progressBar = this.createProgressBar(levelProgress, 20);

            // Get user settings for custom color
            const userSettings = await db.user.findUnique({
                where: { id: interaction.user.id }
            });

            let embedColor: number = Colors.Blue;
            if (userSettings?.embedColor) {
                try {
                    embedColor = parseInt(userSettings.embedColor.replace('#', ''), 16) as number;
                } catch { }
            } else if (osuUser.profile_colour) {
                try {
                    embedColor = parseInt(String(osuUser.profile_colour).replace('#', ''), 16) as number;
                } catch { }
            }

            const modeEmoji: { [key: string]: string } = {
                'osu': '🎯',
                'taiko': '🥁',
                'fruits': '🍎',
                'mania': '🎹'
            };

            const profileBtn = new ButtonBuilder()
                .setLabel('View Profile')
                .setStyle(ButtonStyle.Link)
                .setURL(`https://osu.ppy.sh/users/${osuUser.id}`);

            const container = new ContainerBuilder()
                .setAccentColor(embedColor)
                .addTextDisplayComponents(td => td.setContent(
                    `${modeEmoji[mode]} **${osuUser.username}** ${isLinkedAccount ? '(Your Account)' : ''}\n` +
                    `${osuUser.country?.code ?? ''} ${osuUser.country?.name ?? ''}\n\n` +
                    `**Performance**\n` +
                    `${osuService.formatPP(pp)} • #${globalRank?.toLocaleString() ?? 'N/A'} Global • #${countryRank?.toLocaleString() ?? 'N/A'} ${osuUser.country?.code ?? ''}\n\n` +
                    `**Stats**\n` +
                    `Level ${level} ${progressBar} ${levelProgress}%\n` +
                    `Accuracy: ${osuService.formatAccuracy(accuracy)}\n` +
                    `Play Count: ${playCount.toLocaleString()}\n` +
                    `Play Time: ${playTimeHours.toLocaleString()}h\n` +
                    `Max Combo: ${maxCombo.toLocaleString()}x\n\n` +
                    `**Scores**\n` +
                    `Ranked: ${rankedScore.toLocaleString()}\n` +
                    `Total: ${totalScore.toLocaleString()}\n\n` +
                    `**Grades**\n` +
                    `${osuService.getRankEmoji('XH')} SS: ${gradeCounts.ss ?? 0} • ` +
                    `${osuService.getRankEmoji('SH')} S: ${gradeCounts.s ?? 0} • ` +
                    `${osuService.getRankEmoji('A')} A: ${gradeCounts.a ?? 0}`
                ))
                .addActionRowComponents(row => row.setComponents(profileBtn));

            return interaction.editReply({
                components: [container],
                flags: MessageFlags.IsComponentsV2
            });

        } catch (error: any) {
            console.error('Profile command error:', error);

            const container = new ContainerBuilder()
                .setAccentColor(Colors.Red)
                .addTextDisplayComponents(td => td.setContent(
                    `❌ **Error**\n\n` +
                    `Failed to fetch profile data. Please try again later.\n` +
                    `${error.message ?? 'Unknown error'}`
                ));

            return interaction.editReply({
                components: [container],
                flags: MessageFlags.IsComponentsV2
            });
        }
    }

    private createProgressBar(percentage: number, length: number = 20): string {
        const filled = Math.round((percentage / 100) * length);
        const empty = length - filled;
        return '█'.repeat(filled) + '░'.repeat(empty);
    }
}
