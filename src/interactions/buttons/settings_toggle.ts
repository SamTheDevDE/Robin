import { ButtonInteraction, Colors, ContainerBuilder, MessageFlags } from "discord.js";
import Database from "../../classes/Database";
import Logger from "../../classes/Logger";

export default async function execute(interaction: ButtonInteraction) {
    const logger = Logger.getInstance();
    const db = new Database(logger).getClient()!;

    // Get current settings
    let settings = await db.userSettings.findUnique({
        where: { userId: interaction.user.id }
    });

    if (!settings) {
        settings = await db.userSettings.create({
            data: { userId: interaction.user.id }
        });
    }

    // Map field names to database columns
    const fieldMap: { [key: string]: keyof typeof settings } = {
        'fc': 'notifyFC',
        'top': 'notifyTopPlay',
        'rank': 'notifyRank',
        'medal': 'notifyMedals',
        'anonymize': 'anonymizeData',
        'profile': 'showProfile',
        'recent': 'showRecent',
        'compact': 'compactMode'
    };

    const dbField = fieldMap[field];
    if (!dbField) {
        return interaction.reply({
            content: '❌ Invalid setting!',
            ephemeral: true
        });
    }

    // Toggle the setting
    const currentValue = settings[dbField] as boolean;
    const newValue = !currentValue;

    await db.userSettings.update({
        where: { userId: interaction.user.id },
        data: { [dbField]: newValue }
    });

    // Update the message
    await interaction.deferUpdate();
    
    // Re-fetch the original interaction to update it
    const updatedSettings = await db.userSettings.findUnique({
        where: { userId: interaction.user.id }
    });

    // Determine which panel to refresh based on the field
    if (['fc', 'top', 'rank', 'medal'].includes(field)) {
        await refreshNotificationsPanel(interaction, updatedSettings!);
    } else if (['anonymize', 'profile', 'recent'].includes(field)) {
        await refreshPrivacyPanel(interaction, updatedSettings!);
    } else if (['compact'].includes(field)) {
        await refreshDisplayPanel(interaction, updatedSettings!);
    }
}

async function refreshNotificationsPanel(interaction: ButtonInteraction, settings: any) {
    const { ButtonBuilder, ButtonStyle } = await import("discord.js");
    
    const fcBtn = new ButtonBuilder()
        .setCustomId(`settings_toggle_fc_${interaction.user.id}`)
        .setLabel(`FC Notifications: ${settings.notifyFC ? '✅ ON' : '❌ OFF'}`)
        .setStyle(settings.notifyFC ? ButtonStyle.Success : ButtonStyle.Secondary);

    const topBtn = new ButtonBuilder()
        .setCustomId(`settings_toggle_top_${interaction.user.id}`)
        .setLabel(`Top Play: ${settings.notifyTopPlay ? '✅ ON' : '❌ OFF'}`)
        .setStyle(settings.notifyTopPlay ? ButtonStyle.Success : ButtonStyle.Secondary);

    const rankBtn = new ButtonBuilder()
        .setCustomId(`settings_toggle_rank_${interaction.user.id}`)
        .setLabel(`Rank Milestones: ${settings.notifyRank ? '✅ ON' : '❌ OFF'}`)
        .setStyle(settings.notifyRank ? ButtonStyle.Success : ButtonStyle.Secondary);

    const medalBtn = new ButtonBuilder()
        .setCustomId(`settings_toggle_medal_${interaction.user.id}`)
        .setLabel(`Medals: ${settings.notifyMedals ? '✅ ON' : '❌ OFF'}`)
        .setStyle(settings.notifyMedals ? ButtonStyle.Success : ButtonStyle.Secondary);

    const modeDescriptions: { [key: string]: string } = {
        'dm': 'Direct Messages',
        'channel': 'Specific Channel',
        'both': 'DM & Channel',
        'none': 'Disabled'
    };

    const container = new ContainerBuilder()
        .setAccentColor(Colors.Blue)
        .addTextDisplayComponents(td => td.setContent(
            `🔔 **Notification Settings**\n\n` +
            `Configure what events you want to be notified about:\n\n` +
            `**Current Mode:** ${modeDescriptions[settings.notificationMode]}\n` +
            `${settings.channelId ? `Channel: <#${settings.channelId}>` : ''}\n\n` +
            `Click the buttons below to toggle notifications:`
        ))
        .addActionRowComponents(row => row.setComponents(fcBtn, topBtn))
        .addActionRowComponents(row => row.setComponents(rankBtn, medalBtn));

    await interaction.editReply({
        components: [container],
        flags: MessageFlags.IsComponentsV2
    });
}

async function refreshPrivacyPanel(interaction: ButtonInteraction, settings: any) {
    const { ButtonBuilder, ButtonStyle } = await import("discord.js");

    const anonymizeBtn = new ButtonBuilder()
        .setCustomId(`settings_toggle_anonymize_${interaction.user.id}`)
        .setLabel(`Anonymize Data: ${settings.anonymizeData ? '✅ ON' : '❌ OFF'}`)
        .setStyle(settings.anonymizeData ? ButtonStyle.Success : ButtonStyle.Secondary);

    const profileBtn = new ButtonBuilder()
        .setCustomId(`settings_toggle_profile_${interaction.user.id}`)
        .setLabel(`Show Profile: ${settings.showProfile ? '✅ ON' : '❌ OFF'}`)
        .setStyle(settings.showProfile ? ButtonStyle.Success : ButtonStyle.Secondary);

    const recentBtn = new ButtonBuilder()
        .setCustomId(`settings_toggle_recent_${interaction.user.id}`)
        .setLabel(`Show Recent: ${settings.showRecent ? '✅ ON' : '❌ OFF'}`)
        .setStyle(settings.showRecent ? ButtonStyle.Success : ButtonStyle.Secondary);

    const container = new ContainerBuilder()
        .setAccentColor(Colors.Orange)
        .addTextDisplayComponents(td => td.setContent(
            `🔒 **Privacy Settings**\n\n` +
            `Control who can see your osu! data:\n\n` +
            `**Anonymize Data:** Hides your username from leaderboards\n` +
            `**Show Profile:** Others can view your profile via commands\n` +
            `**Show Recent:** Others can view your recent plays\n\n` +
            `Toggle these options to customize your privacy:`
        ))
        .addActionRowComponents(row => row.setComponents(anonymizeBtn, profileBtn, recentBtn));

    await interaction.editReply({
        components: [container],
        flags: MessageFlags.IsComponentsV2
    });
}

async function refreshDisplayPanel(interaction: ButtonInteraction, settings: any) {
    const { ButtonBuilder, ButtonStyle } = await import("discord.js");

    const modes: { [key: string]: string } = {
        'osu': '🎯 osu!',
        'taiko': '🥁 osu!taiko',
        'fruits': '🍎 osu!catch',
        'mania': '🎹 osu!mania'
    };

    const compactBtn = new ButtonBuilder()
        .setCustomId(`settings_toggle_compact_${interaction.user.id}`)
        .setLabel(`Compact Mode: ${settings.compactMode ? '✅ ON' : '❌ OFF'}`)
        .setStyle(settings.compactMode ? ButtonStyle.Success : ButtonStyle.Secondary);

    const container = new ContainerBuilder()
        .setAccentColor(settings.embedColor ? parseInt(settings.embedColor.replace('#', ''), 16) : Colors.Purple)
        .addTextDisplayComponents(td => td.setContent(
            `🎨 **Display Preferences**\n\n` +
            `**Preferred Mode:** ${modes[settings.preferredMode]}\n` +
            `**Embed Color:** ${settings.embedColor ?? 'Default (Profile Color)'}\n` +
            `**Compact Mode:** ${settings.compactMode ? 'Enabled' : 'Disabled'}\n\n` +
            `Use the buttons below to customize:\n` +
            `• Compact mode shows less detailed information\n` +
            `• Custom embed colors personalize your displays`
        ))
        .addActionRowComponents(row => row.setComponents(compactBtn));

    await interaction.editReply({
        components: [container],
        flags: MessageFlags.IsComponentsV2
    });
}
