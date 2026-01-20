import { pgTable, varchar, pgEnum, boolean, primaryKey } from 'drizzle-orm/pg-core';

export const usrRoles = pgEnum("usr_roles", ["DEVELOPER", "USER"]);

export const usersTable = pgTable("User", {
    id: varchar({ length: 255 }).primaryKey(),
    username: varchar({ length: 255 }).notNull(),
    roles: usrRoles().array().default(['USER']).notNull(),
    isBlacklisted: boolean().default(false).notNull(),
});

export const guildsTable = pgTable("Guilds", {
    id: varchar({ length: 255 }).primaryKey(),
    name: varchar({ length: 255 }).notNull(),
    ownerId: varchar({ length: 255 }).references(() => usersTable.id).notNull(),
});

export const guildMembersTable = pgTable("GuildMembers", {
    userId: varchar({ length: 255 }).references(() => usersTable.id).notNull(),
    guildId: varchar({ length: 255 }).references(() => guildsTable.id).notNull(),
}, (table) => ({
    pk: primaryKey({ columns: [table.userId, table.guildId] }),
}));