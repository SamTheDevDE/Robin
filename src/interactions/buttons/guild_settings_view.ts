import { ButtonInteraction, Colors, ContainerBuilder, MessageFlags, PermissionFlagsBits } from "discord.js";
import Database from "../../classes/Database";
import Logger from "../../classes/Logger";

export default async function execute(interaction: ButtonInteraction) {
    const logger = Logger.getInstance();
    const db = new Database(logger).getClient()!;

    if (!interaction.guildId) {
        return interaction.reply({
            content: '❌ This can only be used in a server!',
            ephemeral: true
        });
    }

    // Check if user is admin
    const member = await interaction.guild?.members.fetch(interaction.user.id);
    if (!member?.permissions.has(PermissionFlagsBits.Administrator)) {
        return interaction.reply({
            content: '❌ Only server administrators can use this!',
            ephemeral: true
        });
    }

    const action = interaction.customId.split('_')[2];

    if (action === 'view') {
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
                `**Guild Name:** ${interaction.guild?.name}\n` +
                `**Guild ID:** ${interaction.guildId}\n` +
                `**Members:** ${interaction.guild?.memberCount}\n\n` +
                `**Notification Channel:** ${notificationChannelName}`
            ));

        return interaction.reply({
            components: [container],
            flags: MessageFlags.IsComponentsV2,
            ephemeral: true
        });
    } else if (action === 'noti') {
        // Show channel selector (requires a modal or another interaction)
        const container = new ContainerBuilder()
            .setAccentColor(Colors.Blue)
            .addTextDisplayComponents(td => td.setContent(
                `📢 **Set Notification Channel**\n\n` +
                `Use \`/guild setnoti <channel>\` to set the notification channel.`
            ));

        return interaction.reply({
            components: [container],
            flags: MessageFlags.IsComponentsV2,
            ephemeral: true
        });
    } else if (action === 'reset') {
        // Reset guild settings
        await db.guild.update({
            where: { id: interaction.guildId },
            data: { notificationChannelId: null }
        }).catch(() => null);

        const container = new ContainerBuilder()
            .setAccentColor(Colors.Green)
            .addTextDisplayComponents(td => td.setContent(
                `✅ **Settings Reset**\n\n` +
                `Guild settings have been reset. The bot will auto-detect notification channels.`
            ));

        return interaction.reply({
            components: [container],
            flags: MessageFlags.IsComponentsV2,
            ephemeral: true
        });
    }
}
