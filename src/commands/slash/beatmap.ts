import {
    SlashCommandBuilder
} from 'discord.js';
import { SlashCommand } from '../../structures/SlashCommand';
import EmbedService from '../../services/EmbedService';

export default class BeatmapCommand extends SlashCommand {
    constructor() {
        super(
            new SlashCommandBuilder()
                .setName('beatmap')
                .setDescription('View beatmap information')
                .addIntegerOption((option: any) =>
                    option
                        .setName('id')
                        .setDescription('Beatmap ID')
                        .setRequired(true)
                ) as SlashCommandBuilder
        );
    }

    async execute(options: any): Promise<any> {
        const interaction = options.interaction;
        try {
            await interaction.deferReply();

            const beatmapId = interaction.options.getInteger('id', true);

            // TODO: Implement beatmap fetching from osu! API
            const embedService = new EmbedService();
            const embed = embedService.createBeatmapEmbed({
                title: 'Example Beatmap Title',
                artist: 'Example Artist',
                mapper: 'Example Mapper',
                beatmapUrl: `https://osu.ppy.sh/b/${beatmapId}`,
                coverUrl: `https://assets.ppy.sh/beatmaps/${beatmapId}/covers/cover.jpg`,
                difficulty: 'Insane',
                difficultyRating: 5.5,
                bpm: 180,
                length: 210,
                drainLength: 180,
                cs: 4.0,
                ar: 9.0,
                od: 8.0,
                hp: 6.0,
                maxCombo: 500
            });

            await interaction.editReply({ embeds: [embed] });
        } catch (error) {
            console.error('Error in beatmap command:', error);
            const embedService = new EmbedService();
            const embed = embedService.createErrorEmbed(
                'Failed to fetch beatmap',
                'Please check the beatmap ID and try again'
            );
            await interaction.editReply({ embeds: [embed] });
        }
    }
}
