import {
    SlashCommandBuilder,
    CommandInteraction
} from 'discord.js';
import { SlashCommand } from '../../structures/SlashCommand';
import EmbedService from '../../services/EmbedService';

export default class TopCommand extends SlashCommand {
    constructor() {
        super(
            new SlashCommandBuilder()
                .setName('top')
                .setDescription('View top plays')
                .addStringOption((option: any) =>
                    option
                        .setName('player')
                        .setDescription('osu! username (optional)')
                        .setRequired(false)
                )
                .addIntegerOption((option: any) =>
                    option
                        .setName('limit')
                        .setDescription('Number of plays to show (1-10)')
                        .setRequired(false)
                        .setMinValue(1)
                        .setMaxValue(10)
                ) as SlashCommandBuilder
        );
    }

    async execute(options: any): Promise<any> {
        const interaction = options.interaction;
        try {
            await interaction.deferReply();

            const player = interaction.options.getString('player');
            const limit = interaction.options.getInteger('limit') || 5;

            // TODO: Implement top plays fetching from osu! API
            const embedService = new EmbedService();
            const embed = embedService.createErrorEmbed(
                'Top plays feature coming soon',
                'This command is still being implemented'
            );

            await interaction.editReply({ embeds: [embed] });
        } catch (error) {
            console.error('Error in top command:', error);
            const embedService = new EmbedService();
            const embed = embedService.createErrorEmbed(
                'Failed to fetch top plays',
                'Please try again later'
            );
            await interaction.editReply({ embeds: [embed] });
        }
    }
}
