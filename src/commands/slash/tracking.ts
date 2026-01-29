import {
    SlashCommandBuilder,
    CommandInteraction,
    PermissionFlagsBits
} from 'discord.js';
import { SlashCommand } from '../../structures/SlashCommand';
import EmbedService from '../../services/EmbedService';

export default class TrackingCommand extends SlashCommand {
    constructor() {
        super(
            new SlashCommandBuilder()
                .setName('tracking')
                .setDescription('Manage player tracking')
                .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
                .addSubcommand(subcommand =>
                    subcommand
                        .setName('add')
                        .setDescription('Add a player to track')
                        .addStringOption(option =>
                            option
                                .setName('username')
                                .setDescription('osu! username')
                                .setRequired(true)
                        )
                        .addUserOption(option =>
                            option
                                .setName('user')
                                .setDescription('Discord user to notify')
                                .setRequired(true)
                        )
                )
                .addSubcommand(subcommand =>
                    subcommand
                        .setName('remove')
                        .setDescription('Stop tracking a player')
                        .addStringOption(option =>
                            option
                                .setName('username')
                                .setDescription('osu! username')
                                .setRequired(true)
                        )
                )
                .addSubcommand(subcommand =>
                    subcommand
                        .setName('list')
                        .setDescription('List all tracked players')
                ) as SlashCommandBuilder
        );
    }

    async execute(options: any): Promise<void> {
        const { interaction } = options;
        try {
            await interaction.deferReply();

            const subcommand = interaction.options.getSubcommand();
            const embedService = new EmbedService();

            if (subcommand === 'add') {
                const username = interaction.options.getString('username', true);
                const user = interaction.options.getUser('user', true);

                // TODO: Add player to tracking
                const embed = embedService.createSuccessEmbed(
                    'Player Added',
                    `Now tracking **${username}** and will notify <@${user.id}>`
                );
                await interaction.editReply({ embeds: [embed] });
            } else if (subcommand === 'remove') {
                const username = interaction.options.getString('username', true);

                // TODO: Remove player from tracking
                const embed = embedService.createSuccessEmbed(
                    'Player Removed',
                    `Stopped tracking **${username}**`
                );
                await interaction.editReply({ embeds: [embed] });
            } else if (subcommand === 'list') {
                // TODO: Fetch and display tracked players
                const embed = embedService.createErrorEmbed(
                    'List view coming soon',
                    'This feature is still being implemented'
                );
                await interaction.editReply({ embeds: [embed] });
            }
        } catch (error) {
            console.error('Error in tracking command:', error);
            const embedService = new EmbedService();
            const embed = embedService.createErrorEmbed(
                'Failed to process tracking command',
                'Please try again later'
            );
            await interaction.editReply({ embeds: [embed] });
        }
    }
}
