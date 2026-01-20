import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import Logger from './Logger'

class Database {
    private static _instance: ReturnType<typeof drizzle> | null = null;
    private _log: Logger;

    public constructor(logger: Logger) {
        this._log = logger;
        this.initialize();
    }

    initialize() {
        if (!Database._instance) {
            const db = drizzle({
                connection: {
                    connectionString: process.env.DATABASE_URL || '',
                    ssl: false
                }
            });
            Database._instance = db;
        }
    }

    getClient() {
        // returns the database client
        return Database._instance;
    }
}

export default Database;