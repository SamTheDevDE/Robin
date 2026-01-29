import { ActivityType, Events } from "discord.js";
import { ExtendedClient } from "../../client";
import Logger from "../../classes/Logger";
import config from "../../config";
import { NotificationService } from "../../services/NotificationService";

// Store notification service instance
let notificationService: NotificationService | null = null;

export default {
    name: Events.ClientReady,
    once: true,
    async execute(client: ExtendedClient) {
        const logger = Logger.getInstance();
        const prefix = config.prefix;
        if (!client.user) return;
        logger.info(`Ready! Logged in as ${client.user.tag}`);
        try {
            client.user.setPresence({
                activities: [{ name: `"${prefix}help" for commands`, type: ActivityType.Playing }],
                status: "online"
            });
        } catch (err) {
            logger.error("Failed to set presence", err);
        }

        // Initialize osu! notification service
        try {
            logger.info('Starting osu! notification service...');
            notificationService = new NotificationService(client as any, client.db, logger);
            notificationService.start();
            logger.info('osu! notification service started successfully');
        } catch (err) {
            logger.error('Failed to start osu! notification service:', err);
        }
    }
}