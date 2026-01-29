import { EmbedBuilder } from "discord.js";
import { Command } from "../../../structures/Command";
import { CommandExecuteOptions } from "../../../types/command";
import * as osu from 'osu-api-v2-js';

function extractId(input: string) {
    const m = input.match(/(beatmapsets|s)\/(\d+)|\/(\d+)(?:$|\?|#)/);
    if (!m) {
        const n = input.match(/(\d+)/);
        return n ? n[1] : null;
    }
    for (let i = 2; i < m.length; i++) if (m[i]) return m[i];
    return null;
}

export default class BeatmapsetCommand extends Command {
    constructor() {
        super({
            name: 'beatmapset',
            description: 'Shows beatmapset info by id or url',
            category: 'osu',
            enabled: true,
            aliases: ['bms','set'],
            cooldown: 1,
            args: { required: true, argList: ['Beatmapset ID or URL'] },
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
        const idInput = args[0];
        if (!idInput) return message.reply('Please provide a beatmapset id or url.');

        const id = extractId(idInput) ?? idInput;
        if (!id) return message.reply('Could not parse beatmapset id from input.');

        const loading = await message.reply('Loading...');

        try {
            const set = await (api as any).getBeatmapset(id);
            if (!set) return message.reply('Beatmapset not found.');

            const title = `${set.artist ?? 'Unknown'} — ${set.title ?? 'Unknown'}`;
            const url = `https://osu.ppy.sh/beatmapsets/${set.id}`;

            const embed = new EmbedBuilder()
                .setTitle(title)
                .setURL(url);

            const thumb = set.covers?.cover ?? set.covers?.list ?? null;
            if (thumb) embed.setThumbnail(thumb);

            embed.addFields([
                    { name: 'Creator', value: String(set.creator?.username ?? set.creator ?? 'N/A'), inline: true },
                    { name: 'Status', value: String(set.status ?? 'N/A'), inline: true },
                    { name: 'Ranked Date', value: set.ranked_date ? new Date(String(set.ranked_date)).toUTCString() : 'N/A', inline: true },
                    { name: 'Favourites', value: String(set.favourite_count ?? set.favorites ?? 'N/A'), inline: true },
                    { name: 'Playcount', value: String(set.play_count ?? set.playcount ?? 'N/A'), inline: true },
                    { name: 'Maps', value: String((set.beatmaps && set.beatmaps.length) ?? set.beatmap_count ?? 'N/A'), inline: true },
                    { name: 'Source', value: String(set.source ?? 'N/A'), inline: true },
                    { name: 'Tags', value: String(set.tags ?? set.tag_string ?? 'N/A'), inline: false }
                ]);

            if (set.covers?.cover) {
                const img = set.covers.cover;
                if (img) embed.setImage(img);
            }

            await loading.edit({ content: '', embeds: [embed] });
        } catch (e: any) {
            console.error(e);
            await loading.edit({ content: 'Error fetching beatmapset: ' + (e?.message ?? String(e)) });
        }
    }
}
