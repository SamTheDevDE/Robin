import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from "discord.js";
import { Command } from "../../../structures/Command";
import { CommandExecuteOptions } from "../../../types/command";
import Database from "../../../classes/Database";
import Logger from "../../../classes/Logger";

export default class LinkCommand extends Command {
    constructor() {
        super({
            name: 'link',
            description: 'Link your osu! account to your Discord account',
            category: "osu",
            aliases: ['linkaccount', 'linkosu'],
            cooldown: 5,
            args: { required: false },
            guildOnly: { enabled: false }
        });
    }

    async execute(options: CommandExecuteOptions): Promise<any> {
        const message = options.message;
        const logger = Logger.getInstance();
        const prisma = new Database(logger).getClient();
        if (!prisma) {
            throw new Error("Prisma client is not initialized.");
        }
        const apiUrl = process.env.API_URL || 'http://localhost:8000';
        const userId = message.author.id;
        
        // Check if user is already linked
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { osuUsername: true }
        });
        
        const isLinked = !!user?.osuUsername;
        
        // Create login URL with Discord user ID as userId parameter
        const loginUrl = `${apiUrl}/api/auth/login?userId=${userId}`;
        
        const embed = new EmbedBuilder()
            .setColor(0xFF66AA)
            .setTitle('osu! Account Linking')
            .setDescription('Click the button below to link your osu! account')
            .addFields(
                {
                    name: 'What happens?',
                    value: 'You\'ll be redirected to osu! where you can authorize this bot to access your profile information.'
                },
                {
                    name: 'Privacy',
                    value: 'We only store your osu! username and user ID to provide osu! commands.'
                }
            )
            .setURL(loginUrl)
            .setTimestamp();

        // Create action row with link button and status button
        const linkButton = new ButtonBuilder()
            .setLabel('Link osu! Account')
            .setURL(loginUrl)
            .setStyle(ButtonStyle.Link);
        
        const statusButton = new ButtonBuilder()
            .setCustomId('osu_status_check');
        
        if (isLinked) {
            // remove link button if linked
            linkButton.setDisabled(true);
            statusButton.setLabel(`✅ Successfully linked! (${user!.osuUsername})`)
                .setStyle(ButtonStyle.Success)
                .setDisabled(true);
        } else {
            statusButton.setLabel('⭕ Not linked - Click to refresh')
                .setStyle(ButtonStyle.Secondary)
                .setDisabled(false);
        }
        
        const row = new ActionRowBuilder<ButtonBuilder>()
            .addComponents(linkButton, statusButton);

        await message.reply({
            embeds: [embed],
            components: [row]
        });
    }
}
