import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from "discord.js";
import { Command } from "../../../structures/Command";
import { CommandExecuteOptions } from "../../../types/command";
import * as osu from 'osu-api-v2-js';

export default class UserSearchCommand extends Command {
    constructor() {
        super({
            name: 'usersearch',
            description: 'Search for osu users or show profile by name',
            category: 'osu',
            enabled: true,
            aliases: ['us','searchuser','usearch'],
            cooldown: 2,
            args: { required: true, argList: ['Username'] },
            guildOnly: { enabled: false }
        });
    }

    async execute(options: CommandExecuteOptions): Promise<any> {
        const message = options.message;
        const args = options.args;
        const osuClientID = Number(process.env.OSU_CLIENT_ID);
        const osuClientSecret = process.env.OSU_CLIENT_SECRET ?? '';
        if (!osuClientID || !osuClientSecret) return message.reply('OSU credentials are not set.');

        const api = new osu.API(osuClientID, osuClientSecret);
        const query = args.join(' ');
        if (!query) return message.reply('Please provide a username or query.');

        const loading = await message.reply('Searching users...');

        try {
            // Try exact fetch first
            try {
                const user = await api.getUser(query);
                const embed = new EmbedBuilder()
                    .setTitle(`${user.username} — Profile`) 
                    .setURL(`https://osu.ppy.sh/users/${user.id}`)
                    .setDescription(`${user.username} • ${user.country?.code ?? ''}`)
                    .setThumbnail(user.avatar_url as string ?? '')
                    .addFields([
                        { name: 'ID', value: String(user.id ?? 'N/A'), inline: true },
                        { name: 'Country', value: String(user.country?.name ?? user.country?.code ?? 'N/A'), inline: true }
                    ]);

                const btn = new ButtonBuilder().setLabel('Open on osu').setStyle(ButtonStyle.Link).setURL(`https://osu.ppy.sh/users/${user.id}`);
                const row = new ActionRowBuilder<ButtonBuilder>().addComponents(btn);

                await loading.edit({ content: '', embeds: [embed], components: [row] });
                return;
            } catch (e) {
                // ignore and fallback to search
            }

            const res: any = await (api as any).searchUser(query, 1);
            const users = Array.isArray(res) ? res : (res ?? []);
            if (!users.length) {
                await loading.edit({ content: `No users found for "${query}".` });
                return;
            }

            const list = users.slice(0, 10);
            const desc = list.map((u: any, i: number) => `**#${i + 1}** ${u.username} — ID ${u.id} • ${u.country?.code ?? ''} — https://osu.ppy.sh/users/${u.id}`).join('\n\n');

            const embed = new EmbedBuilder()
                .setTitle(`User search results for: ${query}`)
                .setDescription(desc)
                .setFooter({ text: `Showing ${list.length} results` });

            await loading.edit({ content: '', embeds: [embed] });
        } catch (e: any) {
            console.error(e);
            await loading.edit({ content: 'Error searching users: ' + (e?.message ?? String(e)) });
        }
    }
}
