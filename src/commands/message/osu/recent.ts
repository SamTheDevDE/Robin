import { EmbedBuilder } from "discord.js";
import { Command } from "../../../structures/Command";
import { CommandExecuteOptions } from "../../../types/command";
import * as osu from 'osu-api-v2-js';

export default class RecentCommand extends Command {
    constructor() {
        super({
            name: 'recent',
            description: 'Show recent plays for a user',
            category: 'osu',
            enabled: true,
            aliases: ['recentplays','rp'],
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
            const recent: any[] = await (api as any).getUserScores(user.id, 'recent') ?? [];

            if (!recent.length) {
                await loading.edit({ content: `${user.username} has no recent plays.` });
                return;
            }

            const embed = new EmbedBuilder()
                .setTitle(`${user.username} — Recent plays`)
                .setURL(`https://osu.ppy.sh/users/${user.id}`);

            const avatar = user.avatar_url ?? null;
            if (avatar) embed.setThumbnail(avatar as string);

                const recentSlice = recent.slice(0, 5);
                const resolved = await Promise.all(recentSlice.map(async (r) => {
                    async function fetchMapData(): Promise<any> {
                        const map = r.beatmap ?? r.beatmapset ?? r.beatmap?.beatmapset ?? r.metadata ?? r.beatmap?.metadata ?? {};
                        if (map && (map.title || map.artist || map.version)) return map;

                        // try beatmapset id first
                        const beatmapsetId = r.beatmapset?.id ?? r.beatmapset_id ?? r.beatmap?.beatmapset?.id ?? null;
                        if (beatmapsetId) {
                            try {
                                const set = await (api as any).getBeatmapset(beatmapsetId).catch(() => null);
                                if (set) return set;
                            } catch {}
                        }

                        // then beatmap id
                        const beatmapId = r.beatmap?.id ?? r.beatmap_id ?? null;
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
                    const artist = map.artist ?? r.beatmapset?.artist ?? map.beatmapset?.artist ?? map.metadata?.artist ?? map.song?.artist ?? map.creator ?? 'Unknown';
                    const name = map.title ?? r.beatmapset?.title ?? map.beatmapset?.title ?? map.metadata?.title ?? map.song?.title ?? 'Unknown';
                    const version = r.version ?? map.version ?? r.grade ?? 'N/A';
                    const title = `${artist} — ${name} [${version}]`;
                    const pp = r.pp ?? r.pp_awarded ?? (r.performance ?? 'N/A');
                    const score = r.score ?? r.total_score ?? (r.score_value ?? 'N/A');
                    // build a beatmap url: prefer beatmap id then beatmapset
                    const beatmapId = r.beatmap?.id ?? r.beatmap_id ?? map.id ?? (map.beatmaps && map.beatmaps[0]?.id) ?? null;
                    const beatmapsetId = r.beatmapset?.id ?? r.beatmapset_id ?? map.beatmapset_id ?? map.beatmapset?.id ?? map.id ?? null;
                    const beatmapUrl = beatmapId ? `https://osu.ppy.sh/beatmaps/${beatmapId}` : (beatmapsetId ? `https://osu.ppy.sh/beatmapsets/${beatmapsetId}` : null);
                    let mods = 'NoMod';
                    if (Array.isArray(r.mods) && r.mods.length) {
                        try {
                            mods = r.mods.map((m: any) => (typeof m === 'string' ? m : (m.acronym ?? String(m)))).join('');
                        } catch {
                            mods = String(r.mods);
                        }
                    } else if (r.mods_string) {
                        mods = r.mods_string;
                    }
                    const rawAcc = r.accuracy ?? r.accuracy_percent ?? r.hit_accuracy ?? r.accuracy_float;
                    const acc = (typeof rawAcc === 'number') ? `${Number(rawAcc).toFixed(2)}%` : (rawAcc ? String(rawAcc) : 'N/A');
                    const date = r.created_at ?? r.date ?? r.play_time ?? null;
                    const linkedTitle = beatmapUrl ? `[${title}](${beatmapUrl})` : title;
                    return `**${linkedTitle}** — ${r.grade ?? r.rank ?? ''} • ${pp}pp • ${score} • ${mods} • ${acc} • ${date ? new Date(String(date)).toUTCString() : ''}`;
                }));

                const description = resolved.join('\n\n');
                if (description) embed.setDescription(description);

                await loading.edit({ content: '', embeds: [embed] });
        } catch (e: any) {
            console.error(e);
            await loading.edit({ content: 'Error fetching recent plays: ' + (e?.message ?? String(e)) });
        }
    }
}
