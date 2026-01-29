import { ButtonBuilder, ButtonStyle, Colors, ContainerBuilder, MessageFlags, PermissionFlagsBits } from "discord.js";
import { SlashCommand, ExtendedSlashCommandBuilder } from "../../structures/SlashCommand";
import { SlashCommandExecuteOptions } from "../../types/command";
import Database from "../../classes/Database";
import Logger from "../../classes/Logger";

export default class GuildCommand extends SlashCommand {
    constructor() {
        const data = new ExtendedSlashCommandBuilder()
            .setName('guild')
            .setDescription('Manage guild settings')
            .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
            .addSubcommand(subcommand =>
                subcommand
                    .setName('settings')
                    .setDescription('View and manage guild settings')
            )
            .addSubcommand(subcommand =>
                subcommand
                    .setName('setnoti')
                    .setDescription('Set the notification channel')
                    .addChannelOption(option =>
                        option
                            .setName('channel')
                            .setDescription('Channel for osu! notifications')
                            .setRequired(true)
                    )
            )
            .addSubcommand(subcommand =>
                subcommand
                    .setName('view')
                    .setDescription('View current guild settings')
            );

        super(data as ExtendedSlashCommandBuilder, {
            category: "admin",
            cooldown: 3,
            ownerOnly: false,
            permissions: { user: ['ADMINISTRATOR'], bot: [] }
        });
    }

    async execute(options: SlashCommandExecuteOptions): Promise<any> {
        const interaction = options.interaction;
        const logger = Logger.getInstance();
        const db = new Database(logger).getClient()!;
        const subcommand = interaction.options.getSubcommand();

        if (!interaction.guildId) {
            return interaction.reply({
                content: '❌ This command can only be used in a server!',
                ephemeral: true
            });
        }

        if (subcommand === 'settings') {
            return this.handleSettings(interaction, db);
        } else if (subcommand === 'setnoti') {
            return this.handleSetNoti(interaction, db);
        } else if (subcommand === 'view') {
            return this.handleView(interaction, db);
        }
    }

    private async handleSettings(interaction: any, db: any) {
        const guild = await db.guild.findUnique({
            where: { id: interaction.guildId }
        });

        // Create buttons for settings menu
        const notificationBtn = new ButtonBuilder()
            .setCustomId('guild_settings_noti')
            .setLabel('Notification Channel')
            .setStyle(ButtonStyle.Secondary);

        const resetBtn = new ButtonBuilder()
            .setCustomId('guild_settings_reset')
            .setLabel('Reset Settings')
            .setStyle(ButtonStyle.Danger);

        const viewBtn = new ButtonBuilder()
            .setCustomId('guild_settings_view')
            .setLabel('View Current Settings')
            .setStyle(ButtonStyle.Primary);

        const notificationChannelName = guild?.notificationChannelId 
            ? `<#${guild.notificationChannelId}>`
            : 'Not set (auto-detecting #osu or #notifications)';

        const container = new ContainerBuilder()
            .setAccentColor(Colors.Blue)
            .addTextDisplayComponents(td => td.setContent(
                `⚙️ **Guild Settings**\n\n` +
                `**Notification Channel:** ${notificationChannelName}\n\n` +
                `Click a button below to modify settings.`
            ))
            .addActionRowComponents(row => row.setComponents(notificationBtn, viewBtn, resetBtn));

        return interaction.reply({
            components: [container],
            flags: MessageFlags.IsComponentsV2,
            ephemeral: true
        });
    }

    private async handleSetNoti(interaction: any, db: any) {
        const channelId = interaction.options.getChannel('channel').id;

        // Verify the channel exists in this guild
        const channel = await interaction.guild.channels.fetch(channelId).catch(() => null);
        if (!channel || !channel.isTextBased()) {
            return interaction.reply({
                content: '❌ Invalid channel! Please select a text channel.',
                ephemeral: true
            });
        }

        // Update guild settings
        const updated = await db.guild.update({
            where: { id: interaction.guildId },
            data: { notificationChannelId: channelId }
        }).catch(() => null);

        if (!updated) {
            // Create guild record if it doesn't exist
            await db.guild.create({
                data: {
                    id: interaction.guildId,
                    name: interaction.guild.name,
                    ownerId: interaction.guild.ownerId,
                    notificationChannelId: channelId
                }
            });
        }

        const container = new ContainerBuilder()
            .setAccentColor(Colors.Green)
            .addTextDisplayComponents(td => td.setContent(
                `✅ **Notification Channel Updated**\n\n` +
                `osu! notifications will now be sent to <#${channelId}>`
            ));

        return interaction.reply({
            components: [container],
            flags: MessageFlags.IsComponentsV2,
            ephemeral: true
        });
    }

    private async handleView(interaction: any, db: any) {
        const guild = await db.guild.findUnique({
            where: { id: interaction.guildId }
        });

        const notificationChannelName = guild?.notificationChannelId 
            ? `<#${guild.notificationChannelId}>`
            : '⚙️ Auto-detecting (#osu or #notifications)';

        const container = new ContainerBuilder()
            .setAccentColor(Colors.Blue)
            .addTextDisplayComponents(td => td.setContent(
                `📋 **Current Guild Settings**\n\n` +
                `**Guild Name:** ${interaction.guild.name}\n` +
                `**Guild ID:** ${interaction.guildId}\n` +
                `**Members:** ${interaction.guild.memberCount}\n\n` +
                `**Notification Channel:** ${notificationChannelName}`
            ));

        return interaction.reply({
            components: [container],
            flags: MessageFlags.IsComponentsV2,
            ephemeral: true
        });
    }
}
