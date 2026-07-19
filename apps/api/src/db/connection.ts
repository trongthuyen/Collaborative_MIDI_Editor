import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;

const dbConfig = {
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT) || 5433,
  user: process.env.DB_USER ?? 'postgres',
  password: process.env.DB_PASSWORD ?? 'postgres',
  database: process.env.DB_NAME ?? 'amamidi',
};

console.log(`[DB] Connecting to ${dbConfig.host}:${dbConfig.port}/${dbConfig.database} as ${dbConfig.user}`);

const pool = new Pool(dbConfig);

pool.on('connect', () => {
  console.log('[DB] New client connected to PostgreSQL');
});

pool.on('error', (err) => {
  console.error('[DB] PostgreSQL pool error:', err.message);
});

// Quick sanity check on startup
pool
  .query('SELECT 1')
  .then(() => {
    console.log('[DB] PostgreSQL connection verified');
  })
  .catch((err) => {
    console.error('[DB] PostgreSQL connection failed:', err.message);
  });

export const db = drizzle(pool);
