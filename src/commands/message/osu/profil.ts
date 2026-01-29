import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from "discord.js";
import { Command } from "../../../structures/Command";
import { CommandExecuteOptions } from "../../../types/command";
import * as osu from 'osu-api-v2-js';

export default class ProfilCommand extends Command {
    constructor() {
        super({
            name: 'profil',
            description: 'Shows the profile info of a given username.',
            category: "osu",
            enabled: true,
                aliases: [],
            cooldown: 0,
            ownerOnly: false,
            permissions: { user: [], bot: [] },
            args: { 
                required: true,
                argList: ['Username']
            },
            guildOnly: { 
                enabled: false,
                whitelist: [],
                blacklist: []
            }
        });
    }

    async execute(options: CommandExecuteOptions): Promise<any> {
        const message = options.message;
        const client = options.client;
        const args = options.args;
        const osuClientID = Number(process.env.OSU_CLIENT_ID);
        const osuClientSecret = process.env.OSU_CLIENT_SECRET ?? '';
        if (!osuClientID || !osuClientSecret) {
            await message.reply('OSU credentials are not set.');
            return;
        }
        const api = new osu.API(osuClientID, osuClientSecret);
        const idOrUsername = args[0];
        if (!idOrUsername) {
            await message.reply('Please provide a username.');
            return;
        }
        const loading = await message.reply('Loading...');

        try {
            const profil = await api.getUser(idOrUsername);

            const stats: any = profil.statistics ?? {};
            const pp = stats.pp ?? stats.pp_raw ?? 'N/A';
            const globalRank = stats.rank?.global ?? stats.global_rank ?? stats.ranks?.global ?? 'N/A';
            const countryRank = stats.rank?.country ?? stats.country_rank ?? stats.ranks?.country ?? 'N/A';
            const level = stats.level?.current ?? (typeof stats.level === 'number' ? Math.floor(stats.level) : 'N/A');
            const accuracy = typeof stats.hit_accuracy === 'number' ? `${stats.hit_accuracy.toFixed(2)}%` : (typeof stats.accuracy === 'number' ? `${stats.accuracy.toFixed(2)}%` : 'N/A');
            const playCount = stats.play_count ?? stats.playcount ?? 'N/A';
            const rankedScore = stats.ranked_score ?? 'N/A';
            const totalScore = stats.total_score ?? 'N/A';
            const maxCombo = stats.maximum_combo ?? stats.max_combo ?? 'N/A';
            const gradeCounts = stats.grade_counts ?? stats.ranks ?? {};
            const joinDate = profil.joined_at ?? profil.join_date ?? profil.created_at ?? profil.registered_at ?? null;

            const embed = new EmbedBuilder()
                .setTitle(`${profil.username ?? 'Unknown'} — osu! profile`);

            const avatar = profil.avatar_url ?? null;
            if (avatar) embed.setThumbnail(avatar as string);

            if (profil.profile_colour) {
                try {
                    const hex = String(profil.profile_colour).replace('#', '');
                    const colorNum = parseInt(hex, 16);
                    if (!Number.isNaN(colorNum)) embed.setColor(colorNum);
                } catch {}
            }

            const cover = (profil.cover_url as string) ?? (profil.cover?.custom_url as string) ?? null;
            if (cover) embed.setImage(cover);

            const fields = [
                { name: 'ID', value: String(profil.id ?? 'N/A'), inline: true },
                { name: 'Country', value: `${profil.country?.code ?? ''} ${profil.country?.name ?? 'N/A'}`.trim(), inline: true },
                { name: 'Global Rank', value: globalRank ? `#${globalRank}` : 'N/A', inline: true },
                { name: 'Country Rank', value: countryRank ? `#${countryRank}` : 'N/A', inline: true },
                { name: 'PP', value: pp !== undefined ? String(pp) : 'N/A', inline: true },
                { name: 'Level', value: String(level ?? 'N/A'), inline: true },
                { name: 'Accuracy', value: accuracy ?? 'N/A', inline: true },
                { name: 'Playcount', value: String(playCount ?? 'N/A'), inline: true },
                { name: 'Ranked Score', value: String(rankedScore ?? 'N/A'), inline: true },
                { name: 'Total Score', value: String(totalScore ?? 'N/A'), inline: true },
                { name: 'Max Combo', value: String(maxCombo ?? 'N/A'), inline: true },
                { name: 'Grades', value: `SS: ${gradeCounts.SS ?? gradeCounts.ss ?? 0} • S: ${gradeCounts.S ?? gradeCounts.s ?? 0} • A: ${gradeCounts.A ?? gradeCounts.a ?? 0}`, inline: true },
                { name: 'Join Date', value: joinDate ? new Date(String(joinDate)).toUTCString() : 'N/A', inline: true },
            ];

            embed.addFields(fields as any[]);
            const btn = new ButtonBuilder()
                .setLabel("To the Profil")
                .setURL(`https://osu.ppy.sh/users/${profil.id}`)
                .setStyle(ButtonStyle.Link);

            const row = new ActionRowBuilder<ButtonBuilder>().addComponents(btn);

            await loading.edit({ content: '', embeds: [embed], components: [row] });
        } catch (e: any) {
            console.error(e);
            await loading.edit({ content: 'Error fetching profile: ' + (e?.message ?? String(e)) });
        }
    }
}