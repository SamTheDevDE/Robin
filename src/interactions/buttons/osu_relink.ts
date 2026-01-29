import { ButtonInteraction, ButtonBuilder, ButtonStyle, Colors, ContainerBuilder, MessageFlags } from "discord.js";
import osuService from "../../services/OsuService";
import crypto from "crypto";

export default async function execute(interaction: ButtonInteraction) {
    // Use Discord user ID as state for OAuth2
    const state = interaction.user.id;
    const authUrl = osuService.getAuthorizationUrl(state);

    const linkBtn = new ButtonBuilder()
        .setLabel('Relink osu! Account')
        .setStyle(ButtonStyle.Link)
        .setURL(authUrl);

    const container = new ContainerBuilder()
        .setAccentColor(Colors.Blue)
        .addTextDisplayComponents(td => td.setContent(
            `🔄 **Relink Your osu! Account**\n\n` +
            `Click the button below to reauthorize your osu! account.\n` +
            `This will refresh your access and update your stored information.\n\n` +
            `Authorization expires in 10 minutes.`
        ))
        .addActionRowComponents(row => row.setComponents(linkBtn));

    return interaction.reply({
        components: [container],
        flags: MessageFlags.IsComponentsV2,
        ephemeral: true
    });
}
