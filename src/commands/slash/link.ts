import { ButtonBuilder, ButtonStyle, Colors, ContainerBuilder, MessageFlags, SlashCommandBuilder } from "discord.js";
import { SlashCommand } from "../../structures/SlashCommand";
import { SlashCommandExecuteOptions } from "../../types/command";
import osuService from "../../services/OsuService";
import Database from "../../classes/Database";
import crypto from "crypto";
import Logger from "../../classes/Logger";

export default class LinkCommand extends SlashCommand {
    constructor() {
        const data = new SlashCommandBuilder()
            .setName('link')
            .setDescription('Link your osu! account to your Discord profile');

        super(data, {
            category: "osu",
            cooldown: 10,
            ownerOnly: false,
            permissions: { user: [], bot: [] }
        });
    }

    async execute(options: SlashCommandExecuteOptions): Promise<any> {
        const interaction = options.interaction;
        const logger = Logger.getInstance();
        const db = new Database(logger).getClient()!;

        // Check if user is already linked
        const existingUser = await db.user.findUnique({
            where: { id: interaction.user.id }
        });

        if (existingUser?.osuId) {
            const unlinkBtn = new ButtonBuilder()
                .setCustomId('osu_unlink')
                .setLabel('Unlink Account')
                .setStyle(ButtonStyle.Danger);

            const refreshBtn = new ButtonBuilder()
                .setCustomId('osu_relink')
                .setLabel('Relink Account')
                .setStyle(ButtonStyle.Secondary);

            const container = new ContainerBuilder()
                .setAccentColor(Colors.Green)
                .addTextDisplayComponents(td => td.setContent(
                    `✅ **Account Already Linked!**\n\n` +
                    `Your Discord account is linked to **${existingUser.osuUsername}**\n` +
                    `Linked on: <t:${Math.floor((existingUser.linkedAt?.getTime() ?? Date.now()) / 1000)}:F>\n\n` +
                    `You can now use commands like \`/profile\` and \`/recent\` without specifying a username!`
                ))
                .addActionRowComponents(row => row.setComponents(refreshBtn, unlinkBtn));

            return interaction.reply({
                components: [container],
                flags: MessageFlags.IsComponentsV2,
                ephemeral: true
            });
        }

        // Use Discord user ID as state for OAuth2
        const state = interaction.user.id;
        
        // Store user in database if not exists
        await db.user.upsert({
            where: { id: interaction.user.id },
            create: {
                id: interaction.user.id,
                username: interaction.user.username,
            },
            update: {}
        });

        // Create authorization URL
        const authUrl = osuService.getAuthorizationUrl(state);

        const linkBtn = new ButtonBuilder()
            .setLabel('Link osu! Account')
            .setStyle(ButtonStyle.Link)
            .setURL(authUrl);

        const container = new ContainerBuilder()
            .setAccentColor(Colors.Blue)
            .addTextDisplayComponents(td => td.setContent(
                `🔗 **Link Your osu! Account**\n\n` +
                `Click the button below to authorize this bot to access your osu! profile.\n\n` +
                `**What this allows:**\n` +
                `• Use commands without typing your username\n` +
                `• Track your scores and receive notifications\n` +
                `• Compare stats with server members\n` +
                `• Get personalized beatmap recommendations\n\n` +
                `**Privacy:** Your account data is stored securely and you can unlink anytime.\n` +
                `This authorization expires in 10 minutes.`
            ))
            .addActionRowComponents(row => row.setComponents(linkBtn));

        await interaction.reply({
            components: [container],
            flags: MessageFlags.IsComponentsV2,
            ephemeral: true
        });

        // Note: The actual OAuth callback needs to be handled by your API server
        // See the API route in src/api/routes/auth.ts
    }
}
