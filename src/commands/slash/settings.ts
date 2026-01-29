import { ButtonBuilder, ButtonStyle, Colors, ContainerBuilder, MessageFlags } from "discord.js";
import { SlashCommand, ExtendedSlashCommandBuilder } from "../../structures/SlashCommand";
import { SlashCommandExecuteOptions } from "../../types/command";
import Database from "../../classes/Database";
import Logger from "../../classes/Logger";

export default class SettingsCommand extends SlashCommand {
    constructor() {
        const data = new ExtendedSlashCommandBuilder()
            .setName('settings')
            .setDescription('Manage your osu! bot settings')
            .addSubcommand(subcommand =>
                subcommand
                    .setName('notifications')
                    .setDescription('Configure notification preferences')
            )
            .addSubcommand(subcommand =>
                subcommand
                    .setName('privacy')
                    .setDescription('Manage privacy settings')
            )
            .addSubcommand(subcommand =>
                subcommand
                    .setName('display')
                    .setDescription('Customize display preferences')
            )
            .addSubcommand(subcommand =>
                subcommand
                    .setName('view')
                    .setDescription('View all your current settings')
            );

        super(data as ExtendedSlashCommandBuilder, {
            category: "osu",
            cooldown: 3,
            ownerOnly: false,
            permissions: { user: [], bot: [] }
        });
    }

    async execute(options: SlashCommandExecuteOptions): Promise<any> {
        const interaction = options.interaction;
        const logger = Logger.getInstance();
        const database = new Database(logger);
        const db = database.getClient()!;
        const subcommand = interaction.options.getSubcommand();

        // Ensure user is linked
        const user = await db.user.findUnique({
            where: { id: interaction.user.id }
        });

        if (!user || !user.osuId) {
            const container = new ContainerBuilder()
                .setAccentColor(Colors.Red)
                .addTextDisplayComponents(td => td.setContent(
                    `❌ **Not Linked**\n\n` +
                    `You need to link your osu! account first to use settings.\n` +
                    `Use \`/link\` to get started!`
                ));

            return interaction.reply({
                components: [container],
                flags: MessageFlags.IsComponentsV2,
                ephemeral: true
            });
        }

        // Get or create user settings
        let settings = await db.userSettings.findUnique({
            where: { userId: interaction.user.id }
        });

        if (!settings) {
            settings = await db.userSettings.create({
                data: { userId: interaction.user.id }
            });
        }

        switch (subcommand) {
            case 'notifications':
                return this.handleNotifications(interaction, settings, database);
            case 'privacy':
                return this.handlePrivacy(interaction, settings, database);
            case 'display':
                return this.handleDisplay(interaction, settings, database);
            case 'view':
                return this.handleView(interaction, settings);
        }
    }

    private async handleNotifications(interaction: any, settings: any, db: Database) {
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

        return interaction.reply({
            components: [container],
            flags: MessageFlags.IsComponentsV2,
            ephemeral: true
        });
    }

    private async handlePrivacy(interaction: any, settings: any, db: Database) {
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

        return interaction.reply({
            components: [container],
            flags: MessageFlags.IsComponentsV2,
            ephemeral: true
        });
    }

    private async handleDisplay(interaction: any, settings: any, db: Database) {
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

        return interaction.reply({
            components: [container],
            flags: MessageFlags.IsComponentsV2,
            ephemeral: true
        });
    }

    private async handleView(interaction: any, settings: any) {
        const container = new ContainerBuilder()
            .setAccentColor(Colors.Green)
            .addTextDisplayComponents(td => td.setContent(
                `⚙️ **Your Settings Overview**\n\n` +
                `**Notifications**\n` +
                `• FC Notifications: ${settings.notifyFC ? '✅' : '❌'}\n` +
                `• Top Play Alerts: ${settings.notifyTopPlay ? '✅' : '❌'}\n` +
                `• Rank Milestones: ${settings.notifyRank ? '✅' : '❌'}\n` +
                `• Medal Tracking: ${settings.notifyMedals ? '✅' : '❌'}\n` +
                `• Mode: ${settings.notificationMode}\n\n` +
                `**Privacy**\n` +
                `• Anonymize Data: ${settings.anonymizeData ? '✅' : '❌'}\n` +
                `• Show Profile: ${settings.showProfile ? '✅' : '❌'}\n` +
                `• Show Recent: ${settings.showRecent ? '✅' : '❌'}\n\n` +
                `**Display**\n` +
                `• Preferred Mode: ${settings.preferredMode}\n` +
                `• Compact Mode: ${settings.compactMode ? '✅' : '❌'}\n` +
                `• Embed Color: ${settings.embedColor ?? 'Default'}\n\n` +
                `Use \`/settings <category>\` to modify these settings.`
            ));

        return interaction.reply({
            components: [container],
            flags: MessageFlags.IsComponentsV2,
            ephemeral: true
        });
    }
}
