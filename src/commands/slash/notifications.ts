import {
    SlashCommandBuilder,
    CommandInteraction,
    PermissionFlagsBits
} from 'discord.js';
import { SlashCommand } from '../../structures/SlashCommand';
import EmbedService from '../../services/EmbedService';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export default class NotificationsCommand extends SlashCommand {
    constructor() {
        super(
            new SlashCommandBuilder()
                .setName('notifications')
                .setDescription('Configure notification settings for this server')
                .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
                .addSubcommand((subcommand) =>
                    subcommand
                        .setName('settings')
                        .setDescription('View notification settings')
                )
                .addSubcommand((subcommand) =>
                    subcommand
                        .setName('channel')
                        .setDescription('Set notification channel')
                        .addChannelOption((option) =>
                            option
                                .setName('channel')
                                .setDescription('Channel to send notifications to')
                                .setRequired(true)
                        )
                )
                .addSubcommand((subcommand) =>
                    subcommand
                        .setName('toggle')
                        .setDescription('Enable/disable notifications')
                        .addBooleanOption((option) =>
                            option
                                .setName('enabled')
                                .setDescription('Enable notifications?')
                                .setRequired(true)
                        )
                ) as SlashCommandBuilder
        );
    }

    async execute(options: any): Promise<void> {
        // If you have a specific type for SlashCommandExecuteOptions, import and use it instead of 'any'
        const interaction = options.interaction ?? options; // fallback for compatibility

        try {
            await interaction.deferReply();

            const subcommand = interaction.options.getSubcommand();
            const guildId = interaction.guildId;

            if (!guildId) {
                throw new Error('This command can only be used in a server');
            }

            const embedService = new EmbedService();

            if (subcommand === 'settings') {
                // TODO: Fetch and display current notification settings
                const embed = embedService.createErrorEmbed(
                    'Settings view coming soon',
                    'This feature is still being implemented'
                );
                await interaction.editReply({ embeds: [embed] });
            } else if (subcommand === 'channel') {
                const channel = interaction.options.getChannel('channel', true);

                // TODO: Update notification channel in database
                const embed = embedService.createSuccessEmbed(
                    'Channel Updated',
                    `Notifications will be sent to <#${channel.id}>`
                );
                await interaction.editReply({ embeds: [embed] });
            } else if (subcommand === 'toggle') {
                const enabled = interaction.options.getBoolean('enabled', true);

                // TODO: Update notification toggle in database
                const embed = embedService.createSuccessEmbed(
                    'Settings Updated',
                    `Notifications are now ${enabled ? '**enabled**' : '**disabled**'}`
                );
                await interaction.editReply({ embeds: [embed] });
            }
        } catch (error) {
            console.error('Error in notifications command:', error);
            const embedService = new EmbedService();
            const embed = embedService.createErrorEmbed(
                'Failed to update settings',
                'Please try again later'
            );
            await interaction.editReply({ embeds: [embed] });
        }
    }
}
