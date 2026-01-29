import { EmbedBuilder } from "discord.js";
import { Command } from "../../../structures/Command";
import { CommandExecuteOptions } from "../../../types/command";
import * as osu from 'osu-api-v2-js';

function extractId(input: string) {
    // Prefer beatmap id after hash like #osu/5469748
    const hash = input.match(/#\w+\/(\d+)/);
    if (hash && hash[1]) return hash[1];

    // Then explicit beatmap or beatmaps path
    const beatmapMatch = input.match(/(?:beatmaps|b)\/(\d+)/);
    if (beatmapMatch && beatmapMatch[1]) return beatmapMatch[1];

    // Fallback to beatmap id anywhere in the string
    const anyId = input.match(/(\d+)/);
    return anyId ? anyId[1] : null;
}

export default class BeatmapCommand extends Command {
    constructor() {
        super({
            name: 'beatmap',
            description: 'Shows beatmap info by id or url',
            category: 'osu',
            enabled: true,
            aliases: ['bm'],
            cooldown: 1,
            args: { required: true, argList: ['Beatmap ID or URL'] },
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
        if (!idInput) return message.reply('Please provide a beatmap id or url.');

        const id = extractId(idInput) ?? idInput;
        console.log(id)
        if (!id) return message.reply('Could not parse beatmap id from input.');

        const loading = await message.reply('Loading...');

        try {
            // Try usual beatmap fetch
            let beatmapResp: any = await (api as any).getBeatmap(id);

            // Normalize possible response shapes
            // Some endpoints return { beatmaps: [...] } or { beatmap: {...} }
            let beatmap: any = null;
            if (!beatmapResp) return await loading.edit({ content: 'Beatmap not found.' });
            if (Array.isArray(beatmapResp.beatmaps) && beatmapResp.beatmaps.length) beatmap = beatmapResp.beatmaps[0];
            else if (beatmapResp.beatmap) beatmap = beatmapResp.beatmap;
            else if (beatmapResp.id) beatmap = beatmapResp;
            else {
                // fallback: try lookup endpoint
                const lookup = await (api as any).lookupBeatmap({ id: Number(id) }).catch(() => null);
                if (lookup && lookup.id) beatmap = lookup;
            }

            if (!beatmap) return await loading.edit({ content: 'Beatmap not found.' });

            // Try to get beatmapset: prefer embedded, otherwise call getBeatmapset, then fallback to lookupBeatmapset
            let beatmapset: any = beatmap.beatmapset ?? null;
            if (!beatmapset && beatmap.beatmapset_id) {
                beatmapset = await (api as any).getBeatmapset(beatmap.beatmapset_id).catch(() => null) ?? null;
            }
            if (beatmapset && Array.isArray(beatmapset.beatmaps) && beatmapset.beatmaps.length === 0) {
                // some endpoints return beatmapset with empty beatmaps; use lookup by beatmap id
                const lookupSet = await (api as any).lookupBeatmapset ? await (api as any).lookupBeatmapset(beatmap.id).catch(() => null) : null;
                if (lookupSet && (lookupSet.beatmaps?.length ?? 0) > 0) beatmapset = lookupSet;
            }
            if (!beatmapset) beatmapset = {};
            const title = `${beatmapset.artist ?? 'Unknown'} — ${beatmapset.title ?? 'Unknown'} [${beatmap.version ?? 'N/A'}]`;
            const url = `https://osu.ppy.sh/beatmaps/${beatmap.id}`;
            const difficulty = (typeof (beatmap.difficulty_rating ?? beatmap.difficulty?.rating) === 'number') ? (beatmap.difficulty_rating ?? beatmap.difficulty?.rating) : null;
            const bpm = typeof (beatmap.bpm ?? beatmapset.bpm) === 'number' ? Math.round(beatmap.bpm ?? beatmapset.bpm) : null;
            const length = beatmap.total_length ?? beatmap.seconds ?? null;
            const cs = beatmap.cs ?? beatmap.diff_aim ?? null;
            const ar = beatmap.ar ?? beatmap.diff_drain ?? null;
            const od = beatmap.od ?? beatmap.diff_overall ?? null;
            const hp = beatmap.hp ?? beatmap.diff_size ?? null;
            const maxCombo = beatmap.max_combo ?? null;
            const status = (beatmap.status ?? beatmap.set?.status ?? beatmapset.status ?? null);

            const embed = new EmbedBuilder()
                .setTitle(title)
                .setURL(url)
                .addFields([
                    { name: 'Difficulty', value: difficulty !== null ? String(Number(difficulty).toFixed(4)) : 'N/A', inline: true },
                    { name: 'BPM', value: bpm !== null ? String(bpm) : 'N/A', inline: true },
                    { name: 'Length', value: typeof length === 'number' ? `${Math.floor((length as number) / 60)}:${String((length as number) % 60).padStart(2, '0')}` : 'N/A', inline: true },
                    { name: 'CS / AR / OD / HP', value: `${cs ?? 'N/A'} / ${ar ?? 'N/A'} / ${od ?? 'N/A'} / ${hp ?? 'N/A'}`, inline: true },
                    { name: 'Max Combo', value: maxCombo !== null ? String(maxCombo) : 'N/A', inline: true },
                    { name: 'Status', value: status ? String(status).charAt(0).toUpperCase() + String(status).slice(1) : 'N/A', inline: true },
                    { name: 'Creator', value: String(beatmapset.creator?.username ?? beatmap.creator ?? beatmapset.creator ?? 'N/A'), inline: true },
                    { name: 'Beatmapset', value: String(beatmapset.id ?? 'N/A'), inline: true },
                    { name: 'Tags', value: (function () {
                        const t = beatmapset.tags ?? beatmapset.tag_string ?? null;
                        if (!t) return 'N/A';
                        const s = Array.isArray(t) ? t.join(' ') : String(t);
                        return s.length > 1024 ? s.slice(0, 1021) + '...' : s;
                    })(), inline: false }
                ]);
            const thumb = beatmapset.covers?.cover ?? beatmapset.covers?.cover_raw ?? beatmapset.covers?.list ?? null;
            if (thumb) embed.setThumbnail(thumb);

            if (beatmapset.covers?.cover) {
                const img = beatmapset.covers.cover;
                if (img) embed.setImage(img);
            }

            await loading.edit({ content: '', embeds: [embed] });
        } catch (e: any) {
            console.error(e);
            await loading.edit({ content: 'Error fetching beatmap: ' + (e?.message ?? String(e)) });
        }
    }
}
