import { Colors, ContainerBuilder, MessageFlags } from "discord.js";
import { SlashCommand, ExtendedSlashCommandBuilder } from "../../structures/SlashCommand";
import { SlashCommandExecuteOptions } from "../../types/command";
import Database from "../../classes/Database";
import Logger from "../../classes/Logger";
import osuService from "../../services/OsuService";

export default class DevNotifyCommand extends SlashCommand {
    constructor() {
        const data = new ExtendedSlashCommandBuilder()
            .setName('devnotify')
            .setDescription('(DEV) Force trigger notification check');

        super(data as ExtendedSlashCommandBuilder, {
            category: "developer",
            cooldown: 0,
            ownerOnly: true,
            permissions: { user: [], bot: [] },
        });
    }

    async execute(options: SlashCommandExecuteOptions): Promise<any> {
        const interaction = options.interaction;
        const logger = Logger.getInstance();
        const db = new Database(logger).getClient()!;

        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        try {
            // Import NotificationService dynamically
            const { NotificationService } = await import('../../services/NotificationService');
            
            // Get the client and create notification service instance
            const client = interaction.client as any;
            const notificationService = new NotificationService(client, client.db, logger);
            
            // Trigger the notification check manually
            logger.info('Manual notification check triggered by developer');
            await (notificationService as any).checkAllUsers();

            const container = new ContainerBuilder()
                .setAccentColor(Colors.Green)
                .addTextDisplayComponents(td => td.setContent(
                    `✅ **Notification Check Triggered**\n\n` +
                    `The notification system has been manually triggered.\n` +
                    `Check the console logs for details about found scores.`
                ));

            return interaction.editReply({
                components: [container],
                flags: MessageFlags.IsComponentsV2
            });

        } catch (error: any) {
            logger.error('Dev notify error:', error);
            return interaction.editReply({
                content: `❌ Error: ${error.message}`
            });
        }
    }
}
