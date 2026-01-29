import { Events, Guild } from "discord.js";
import { ExtendedClient } from "../../client";
import Logger from "../../classes/Logger";
import Database from '../../classes/Database';

const logger = Logger.getInstance();
const prisma = new Database(logger).getClient();

if (!prisma) {
    logger.error("Prisma client is not initialized.");
    throw new Error("Prisma client is not initialized.");
}

export default {
    name: Events.GuildCreate,
    once: false,
    async execute(guild: Guild, client: ExtendedClient) {
        const logger = Logger.getInstance();
        const members = await guild.members.fetch();
        const memberIds = members.map(m => m.id);

        try {
            // Get existing users from database
            const existingUsers = await prisma.user.findMany({
                where: {
                    id: { in: memberIds }
                },
                select: { id: true }
            });
            const existingUserIds = existingUsers.map(u => u.id);

            // Create users that don't exist
            const usersToCreate = memberIds.filter(id => !existingUserIds.includes(id));
            if (usersToCreate.length > 0) {
                await prisma.user.createMany({
                    data: usersToCreate.map(id => {
                        const member = members.get(id);
                        return {
                            id: id,
                            username: member?.user.username ?? 'Unknown'
                        };
                    }),
                    skipDuplicates: true
                });
            }

            // Check if guild exists
            const guildInDatabase = await prisma.guild.findUnique({
                where: { id: guild.id }
            });

            if (!guildInDatabase) {
                // Create guild with members
                await prisma.guild.create({
                    data: {
                        id: guild.id,
                        name: guild.name,
                        ownerId: guild.ownerId,
                        members: {
                            createMany: {
                                data: memberIds.map(userId => ({
                                    userId: userId
                                })),
                                skipDuplicates: true
                            }
                        }
                    }
                });

                logger.debug(`Successfully created the guild ${guild.name}(${guild.id}) in the database`);
            }
        } catch (error) {
            logger.error(`Error handling guild create for ${guild.name}(${guild.id}):`, error);
        }
    }
}