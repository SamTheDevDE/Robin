import { ButtonInteraction, ButtonBuilder, ButtonStyle, ActionRowBuilder } from 'discord.js';
import { ButtonOptions } from "../../types/interaction";
import Database from "../../classes/Database";
import Logger from "../../classes/Logger";

const handler: ButtonOptions = {
  customId: "osu_status_check",
  async execute(interaction: ButtonInteraction, args: string[]) {
    const logger = Logger.getInstance();
    const prisma = new Database(logger).getClient();
    if (!prisma) {
      throw new Error("Prisma client is not initialized.");
    }

    const userId = interaction.user.id;
    const apiUrl = process.env.API_URL || 'http://localhost:8000';
    const loginUrl = `${apiUrl}/api/auth/login?userId=${userId}`;

    // Show loading state
    const linkButton = new ButtonBuilder()
      .setLabel('Link osu! Account')
      .setURL(loginUrl)
      .setStyle(ButtonStyle.Link);
    
    const loadingButton = new ButtonBuilder()
      .setCustomId('osu_status_check')
      .setLabel('🟡 Checking...')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(true);
    
    const loadingRow = new ActionRowBuilder<ButtonBuilder>()
      .addComponents(linkButton, loadingButton);

    await interaction.update({
      components: [loadingRow]
    });

    // Check if user is linked
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { osuUsername: true }
    });
    
    const isLinked = !!user?.osuUsername;

    // Update with final status
    const statusButton = new ButtonBuilder()
      .setCustomId('osu_status_check');
    
    if (isLinked) {
      statusButton.setLabel(`✅ Successfully linked! (${user!.osuUsername})`)
        .setStyle(ButtonStyle.Success)
        .setDisabled(true);
    } else {
      statusButton.setLabel('⭕ Not linked - Click to refresh')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(false);
    }
    
    const finalRow = new ActionRowBuilder<ButtonBuilder>()
      .addComponents(linkButton, statusButton);

    await interaction.editReply({
      components: [finalRow]
    });
  }
};

export default handler;
