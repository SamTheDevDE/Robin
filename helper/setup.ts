#!/usr/bin/env bun

import { execSync } from 'child_process';
import { existsSync, copyFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import Logger from '../src/classes/Logger';

const logger = Logger.getInstance();
const { info, debug, error } = logger;

function prompt(question: string, defaultValue?: string): string {
  const readline = require('readline-sync');
  return readline.question(`${question}${defaultValue ? ` [${defaultValue}]` : ''}: `) || defaultValue || '';
}

async function main() {
  info('Starting setup...');
  info('Installing packages with Bun...');
  try {
    execSync('bun install', { stdio: 'inherit' });
    info('Packages installed.');
  } catch (err) {
    error('Failed to install packages');
    throw err;
  }

  const envPath = '.env';
  if (!existsSync(envPath)) {
    info('.env file not found. Creating it...');
    const botToken = prompt('Enter your Discord Bot Token');
    const databaseUrl = prompt('Enter your PostgreSQL Database URL (e.g., postgresql://user:pass@localhost:5432/dbname)');

    writeFileSync(envPath, `BOT_TOKEN=${botToken}\nDATABASE_URL=${databaseUrl}\n`);
    info('.env created.');
  } else {
    info('.env already exists.');
  }
  const configPath = join('src', 'config.ts');
  const exampleConfigPath = join('src', 'example.config.ts');
  if (!existsSync(configPath)) {
    info('src/config.ts not found. Copying from example.config.ts...');
    copyFileSync(exampleConfigPath, configPath);
    info('Please edit src/config.ts if needed.');
    info('config.ts created.');
  } else {
    info('config.ts already exists.');
  }

  info('Creating database if it doesn\'t exist...');
  try {
    execSync('bun run helper/create-db.ts', { stdio: 'inherit' });
    info('Database check/create completed.');
  } catch (err) {
    error('Failed to create/check database');
    throw err;
  }

  info('Pushing schema to database...');
  try {
    execSync('bunx drizzle-kit push', { stdio: 'inherit' });
    info('Schema pushed to database.');
  } catch (err) {
    error('Failed to push schema');
    throw err;
  }

  info('Setup completed! You can now run \'bun run dev\' to start the bot.');
}

main().catch((err) => {
  error('Setup failed');
  console.error(err);
  process.exit(1);
});