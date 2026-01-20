import { Events, Guild } from "discord.js";
import { ExtendedClient } from "../../client";
import Logger from "../../classes/Logger";
import Database from "../../classes/Database";
import { usersTable, guildsTable, guildMembersTable } from "../../db/schema";
import { eq, inArray } from "drizzle-orm";

export default {
    name: Events.GuildCreate,
    once: false,
    async execute(guild: Guild, client: ExtendedClient) {
        const logger = Logger.getInstance();
        const database = new Database(logger);
        const db = database.getClient();
        const members = await guild.members.fetch();
        const memberIds = members.map(m => m.id);

        // Get existing users from database
        const dbUsers = await db?.select().from(usersTable).where(inArray(usersTable.id, memberIds));
        const existingUserIds = dbUsers?.map(u => u.id) ?? [];

        // Create users that don't exist
        const usersToCreate = memberIds.filter(id => !existingUserIds.includes(id));
        if (usersToCreate.length > 0) {
            const userInserts = usersToCreate.map(id => {
                const member = members.get(id);
                return {
                    id: id,
                    username: member?.user.username ?? 'Unknown'
                };
            });
            await db?.insert(usersTable).values(userInserts);
        }

        // Check if guild exists
        const guildResult = await db?.select().from(guildsTable).where(eq(guildsTable.id, guild.id));
        const guildInDatabase = guildResult?.[0];

        if (!guildInDatabase) {
            // Create guild
            await db?.insert(guildsTable).values({
                id: guild.id,
                name: guild.name,
                ownerId: guild.ownerId
            });

            // Add members to guildMembersTable
            const memberInserts = memberIds.map(userId => ({
                userId: userId,
                guildId: guild.id
            }));
            await db?.insert(guildMembersTable).values(memberInserts);

            logger.debug(`Successfully created the guild ${guild.name}(${guild.id}) in the database`);
        }
    }
}