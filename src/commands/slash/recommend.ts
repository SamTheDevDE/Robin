import { ButtonBuilder, ButtonStyle, Colors, ContainerBuilder, MessageFlags } from "discord.js";
import { SlashCommand, ExtendedSlashCommandBuilder } from "../../structures/SlashCommand";
import { SlashCommandExecuteOptions } from "../../types/command";
import osuService from "../../services/OsuService";
import Database from "../../classes/Database";
import Logger from "../../classes/Logger";

export default class RecommendCommand extends SlashCommand {
    constructor() {
        const data = new ExtendedSlashCommandBuilder()
            .setName('recommend')
            .setDescription('Get beatmap recommendations based on your skill level')
            .addStringOption(option =>
                option
                    .setName('difficulty')
                    .setDescription('Difficulty range (auto-detected if not specified)')
                    .setRequired(false)
                    .addChoices(
                        { name: 'Easy (1-2★)', value: '1-2' },
                        { name: 'Normal (2-3★)', value: '2-3' },
                        { name: 'Hard (3-4★)', value: '3-4' },
                        { name: 'Insane (4-5★)', value: '4-5' },
                        { name: 'Expert (5-6★)', value: '5-6' },
                        { name: 'Expert+ (6-7★)', value: '6-7' },
                        { name: 'Master (7+★)', value: '7-10' }
                    )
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
            cooldown: 10,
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
            const difficultyInput = interaction.options.getString('difficulty');
            const mode = interaction.options.getString('mode') ?? 'osu';

            // Check if user is linked
            const linkedUser = await db.user.findUnique({
                where: { id: interaction.user.id }
            });

            if (!linkedUser || !linkedUser.osuId) {
                const container = new ContainerBuilder()
                    .setAccentColor(Colors.Red)
                    .addTextDisplayComponents(td => td.setContent(
                        `❌ **No Linked Account**\n\n` +
                        `You need to link your osu! account to get personalized recommendations!\n` +
                        `Use \`/link\` to link your account.\n\n` +
                        `Alternatively, you can manually specify a difficulty range.`
                    ));

                return interaction.editReply({
                    components: [container],
                    flags: MessageFlags.IsComponentsV2
                });
            }

            // Get user stats to determine appropriate difficulty
            const osuUser = await osuService.getUser(linkedUser.osuId);
            
            let minDiff: number, maxDiff: number;
            
            if (difficultyInput) {
                const [min, max] = difficultyInput.split('-').map(Number);
                minDiff = min;
                maxDiff = max;
            } else {
                // Auto-detect difficulty based on user stats
                const pp = osuUser.statistics?.pp ?? 0;
                
                if (pp < 500) {
                    minDiff = 1; maxDiff = 2.5;
                } else if (pp < 1500) {
                    minDiff = 2; maxDiff = 3.5;
                } else if (pp < 3000) {
                    minDiff = 3; maxDiff = 4.5;
                } else if (pp < 5000) {
                    minDiff = 4; maxDiff = 5.5;
                } else if (pp < 7000) {
                    minDiff = 5; maxDiff = 6.5;
                } else if (pp < 10000) {
                    minDiff = 6; maxDiff = 7.5;
                } else {
                    minDiff = 7; maxDiff = 10;
                }
            }

            // Search for beatmaps
            const searchResults = await osuService.searchBeatmaps('', {
                mode,
                status: 'ranked',
                sort: 'rating_desc'
            });

            if (!searchResults || !searchResults.beatmapsets || searchResults.beatmapsets.length === 0) {
                const container = new ContainerBuilder()
                    .setAccentColor(Colors.Orange)
                    .addTextDisplayComponents(td => td.setContent(
                        `📊 **No Recommendations Found**\n\n` +
                        `Couldn't find suitable beatmaps for your skill level.\n` +
                        `Try adjusting the difficulty range or try again later.`
                    ));

                return interaction.editReply({
                    components: [container],
                    flags: MessageFlags.IsComponentsV2
                });
            }

            // Filter beatmaps by difficulty and select random ones
            const suitableBeatmaps: any[] = [];
            for (const beatmapset of searchResults.beatmapsets) {
                if (!beatmapset.beatmaps) continue;
                
                const matchingDiffs = beatmapset.beatmaps.filter((b: any) => {
                    const diff = b.difficulty_rating ?? b.difficultyrating ?? b.difficulty ?? 0;
                    return diff >= minDiff && diff <= maxDiff && b.mode_int === this.getModeInt(mode);
                });

                if (matchingDiffs.length > 0) {
                    suitableBeatmaps.push({
                        beatmapset,
                        beatmap: matchingDiffs[0]
                    });
                }

                if (suitableBeatmaps.length >= 5) break;
            }

            if (suitableBeatmaps.length === 0) {
                const container = new ContainerBuilder()
                    .setAccentColor(Colors.Orange)
                    .addTextDisplayComponents(td => td.setContent(
                        `📊 **No Matching Beatmaps**\n\n` +
                        `No beatmaps found in the ${minDiff}-${maxDiff}★ range.\n` +
                        `Try a different difficulty range!`
                    ));

                return interaction.editReply({
                    components: [container],
                    flags: MessageFlags.IsComponentsV2
                });
            }

            // Build recommendations text
            let recommendationsText = '';
            for (let i = 0; i < suitableBeatmaps.length; i++) {
                const { beatmapset, beatmap } = suitableBeatmaps[i];
                const difficulty = beatmap.difficulty_rating ?? beatmap.difficultyrating ?? 0;
                const length = beatmap.total_length ?? 0;
                const bpm = beatmap.bpm ?? 0;

                recommendationsText += `**${i + 1}.** ${beatmapset.artist} - ${beatmapset.title}\n`;
                recommendationsText += `   [${beatmap.version}] • ${difficulty.toFixed(2)}★ • ${this.formatTime(length)} • ${bpm} BPM\n`;
                recommendationsText += `   [View Map](https://osu.ppy.sh/beatmapsets/${beatmapset.id}#${mode}/${beatmap.id})\n\n`;
            }

            const modeEmoji: { [key: string]: string } = {
                'osu': '🎯',
                'taiko': '🥁',
                'fruits': '🍎',
                'mania': '🎹'
            };

            const container = new ContainerBuilder()
                .setAccentColor(Colors.Blue)
                .addTextDisplayComponents(td => td.setContent(
                    `${modeEmoji[mode]} **Beatmap Recommendations**\n` +
                    `Difficulty Range: ${minDiff}-${maxDiff}★\n` +
                    `Based on your ${osuUser.statistics?.pp?.toLocaleString() ?? 0}pp skill level\n\n` +
                    recommendationsText +
                    `*Click the links to view beatmaps on the osu! website*`
                ));

            return interaction.editReply({
                components: [container],
                flags: MessageFlags.IsComponentsV2
            });

        } catch (error: any) {
            console.error('Recommend command error:', error);

            const container = new ContainerBuilder()
                .setAccentColor(Colors.Red)
                .addTextDisplayComponents(td => td.setContent(
                    `❌ **Error**\n\n` +
                    `Failed to generate recommendations. Please try again later.\n` +
                    `${error.message ?? 'Unknown error'}`
                ));

            return interaction.editReply({
                components: [container],
                flags: MessageFlags.IsComponentsV2
            });
        }
    }

    private formatTime(seconds: number): string {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    private getModeInt(mode: string): number {
        const modeMap: { [key: string]: number } = {
            'osu': 0,
            'taiko': 1,
            'fruits': 2,
            'mania': 3
        };
        return modeMap[mode] ?? 0;
    }
}
