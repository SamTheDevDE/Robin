import { ButtonInteraction, Colors, ContainerBuilder, MessageFlags } from "discord.js";
import Database from "../../classes/Database";
import Logger from "../../classes/Logger";

export default async function execute(interaction: ButtonInteraction) {
    
    const logger = Logger.getInstance();
    const db = new Database(logger).getClient();

    if (db === null) {
        logger.error('Database client is null in osu_unlink interaction');
        return interaction.reply({
            content: '❌ An internal error occurred. Please try again later.',
            ephemeral: true
        });
    }

    const user = await db.user.findUnique({
        where: { id: interaction.user.id }
    });

    if (!user || !user.osuId) {
        const container = new ContainerBuilder()
            .setAccentColor(Colors.Red)
            .addTextDisplayComponents(td => td.setContent(
                `❌ **Not Linked**\n\n` +
                `Your account is not linked to osu! Use \`/link\` to link your account.`
            ));

        return interaction.reply({
            components: [container],
            flags: MessageFlags.IsComponentsV2,
            ephemeral: true
        });
    }

    // Unlink the account
    await db.user.update({
        where: { id: interaction.user.id },
        data: {
            osuId: null,
            osuUsername: null,
            osuAccessToken: null,
            osuRefreshToken: null,
            osuTokenExpiry: null,
            linkedAt: null
        }
    });

    const container = new ContainerBuilder()
        .setAccentColor(Colors.Orange)
        .addTextDisplayComponents(td => td.setContent(
            `✅ **Account Unlinked**\n\n` +
            `Your osu! account **${user.osuUsername}** has been unlinked.\n` +
            `You can relink anytime using \`/link\`.`
        ));

    return interaction.reply({
        components: [container],
        flags: MessageFlags.IsComponentsV2,
        ephemeral: true
    });
}
