import { EmbedBuilder } from "discord.js";
import { Command } from "../../../structures/Command";
import { CommandExecuteOptions } from "../../../types/command";
import * as osu from 'osu-api-v2-js';

export default class BmSearchCommand extends Command {
    constructor() {
        super({
            name: 'bmsearch',
            description: 'Search beatmapsets by query',
            category: 'osu',
            enabled: true,
            aliases: ['searchbm','searchbeatmap','bmfind'],
            cooldown: 2,
            args: { required: true, argList: ['Query'] },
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
        if (!query) return message.reply('Please provide a search query.');

        const loading = await message.reply('Searching beatmaps...');

        try {
            const res: any = await (api as any).searchBeatmapsets({ q: query, m: 'osu' });
            const sets = res?.beatmapsets ?? res?.items ?? res ?? [];
            if (!sets || (Array.isArray(sets) && sets.length === 0)) {
                await loading.edit({ content: `No beatmapsets found for "${query}".` });
                return;
            }

            const list = (Array.isArray(sets) ? sets : Object.values(sets)).slice(0, 10);
            const desc = list.map((s: any, i: number) => {
                const id = s.id ?? s.beatmapset_id ?? s.beatmapset?.id ?? 'N/A';
                const artist = s.artist ?? s.beatmapset?.artist ?? 'Unknown';
                const title = s.title ?? s.beatmapset?.title ?? 'Unknown';
                const version = s.version ?? 'N/A';
                return `**#${i + 1}** ${artist} — ${title} [${version}] — https://osu.ppy.sh/beatmapsets/${id}`;
            }).join('\n\n');

            const embed = new EmbedBuilder()
                .setTitle(`Search results for: ${query}`)
                .setDescription(desc)
                .setFooter({ text: `Showing ${list.length} results` });

            await loading.edit({ content: '', embeds: [embed] });
        } catch (e: any) {
            console.error(e);
            await loading.edit({ content: 'Error searching beatmapsets: ' + (e?.message ?? String(e)) });
        }
    }
}
