import { EmbedBuilder } from "discord.js";
import { Command } from "../../../structures/Command";
import { CommandExecuteOptions } from "../../../types/command";
import * as osu from 'osu-api-v2-js';

export default class TopCommand extends Command {
    constructor() {
        super({
            name: 'top',
            description: 'Show top plays (best) for a user',
            category: 'osu',
            enabled: true,
            aliases: ['best','tops'],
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
        const idOrName = args[0];
        if (!idOrName) return message.reply('Please provide a username.');

        const loading = await message.reply('Loading...');

        try {
            const user = await api.getUser(idOrName);
            const best: any[] = await (api as any).getUserScores(user.id, 'best') ?? [];
            console.log(best)

            if (!best.length) {
                await loading.edit({ content: `${user.username} has no best plays.` });
                return;
            }

            const embed = new EmbedBuilder()
                .setTitle(`${user.username} — Top plays`)
                .setURL(`https://osu.ppy.sh/users/${user.id}`);

            const avatar = user.avatar_url ?? null;
            if (avatar) embed.setThumbnail(avatar as string);

            // Resolve map metadata for each score where needed
            const topSlice = best.slice(0, 10);
            const resolved = await Promise.all(topSlice.map(async (b, i) => {
                // helper to fetch beatmap if metadata missing
                async function fetchMapData(): Promise<any> {
                    const map = b.beatmap ?? b.beatmapset ?? b.beatmap?.beatmapset ?? b.metadata ?? b.beatmap?.metadata ?? {};
                    if (map && (map.title || map.artist || map.version)) return map;

                    // try to find beatmapset id first
                    const beatmapsetId = b.beatmapset?.id ?? b.beatmapset_id ?? b.beatmap?.beatmapset?.id ?? null;
                    if (beatmapsetId) {
                        try {
                            const set = await (api as any).getBeatmapset(beatmapsetId).catch(() => null);
                            if (set) return set;
                        } catch {}
                    }

                    // then try beatmap id
                    const beatmapId = b.beatmap?.id ?? b.beatmap_id ?? null;
                    if (beatmapId) {
                        try {
                            const resp: any = await (api as any).getBeatmap(beatmapId).catch(() => null);
                            if (!resp) return map;
                            if (Array.isArray(resp.beatmaps) && resp.beatmaps.length) {
                                const bm = resp.beatmaps[0];
                                return bm.beatmapset ?? bm;
                            }
                            if (resp.beatmap) return resp.beatmap.beatmapset ?? resp.beatmap;
                            if (resp.id) return resp.beatmapset ?? resp;
                            return map;
                        } catch {
                            return map;
                        }
                    }

                    return map;
                }

                const map = await fetchMapData();
                const artist = map.artist ?? b.beatmapset?.artist ?? map.beatmapset?.artist ?? map.metadata?.artist ?? map.song?.artist ?? map.creator ?? 'Unknown';
                const name = map.title ?? b.beatmapset?.title ?? map.beatmapset?.title ?? map.metadata?.title ?? map.song?.title ?? 'Unknown';
                const version = b.version ?? map.version ?? map.diff ?? map.difficulty ?? 'N/A';
                const title = `${artist} — ${name} [${version}]`;
                const pp = b.pp ?? b.pp_awarded ?? (b.performance ?? 'N/A');
                const score = b.score ?? b.total_score ?? (b.score_value ?? 'N/A');
                const beatmapId = b.beatmap?.id ?? b.beatmap_id ?? map.id ?? (map.beatmaps && map.beatmaps[0]?.id) ?? null;
                const beatmapsetId = b.beatmapset?.id ?? b.beatmapset_id ?? map.beatmapset_id ?? map.beatmapset?.id ?? map.id ?? null;
                const beatmapUrl = beatmapId ? `https://osu.ppy.sh/beatmaps/${beatmapId}` : (beatmapsetId ? `https://osu.ppy.sh/beatmapsets/${beatmapsetId}` : null);
                let mods = 'NoMod';
                if (Array.isArray(b.mods) && b.mods.length) {
                    try {
                        mods = b.mods.map((m: any) => (typeof m === 'string' ? m : (m.acronym ?? String(m)))).join('');
                    } catch {
                        mods = String(b.mods);
                    }
                } else if (b.mods_string) {
                    mods = b.mods_string;
                }
                const linkedTitle = beatmapUrl ? `[${title}](${beatmapUrl})` : title;
                return `**#${i + 1} ${linkedTitle}** — ${pp}pp • ${score} • ${mods}`;
            }));

            const description = resolved.join('\n\n');
            if (description) embed.setDescription(description);

            await loading.edit({ content: '', embeds: [embed] });
        } catch (e: any) {
            console.error(e);
            await loading.edit({ content: 'Error fetching top plays: ' + (e?.message ?? String(e)) });
        }
    }
}
