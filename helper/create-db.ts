import 'dotenv/config';
import { Client } from 'pg';

async function createDatabaseIfNotExists() {
  const databaseUrl = process.env.DATABASE_URL;
  const dbName = process.env.DATABASE || 'herion';
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is not set');
  }

  const url = new URL(databaseUrl + "postgres");
  const client = new Client({ connectionString: url.toString() });

  try {
    await client.connect();
    console.log('Connected to PostgreSQL maintenance database');
    const res = await client.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [dbName]
    );

    if (res.rows.length === 0) {
      console.log(`Database '${dbName}' does not exist. Creating...`);
      await client.query(`CREATE DATABASE "${dbName}"`);
      console.log(`Database '${dbName}' created successfully`);
    } else {
      console.log(`Database '${dbName}' already exists`);
    }
  } catch (error) {
    console.error('Error creating database:', error);
    throw error;
  } finally {
    await client.end();
  }
}

createDatabaseIfNotExists().catch(console.error);