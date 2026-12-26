import pg from 'pg';
import fs from 'fs';
import path from 'path';

const { Client } = pg;

async function runMigration() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL environment variable is required to run migrations.');
  }

  console.log('Connecting to PostgreSQL database...');
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false }
  });

  try {
    await client.connect();
    console.log('✓ Successfully connected to PostgreSQL database!');

    const sqlPath = path.resolve(process.cwd(), 'supabase/migrations/20261226_reviewlens_schema.sql');
    console.log(`Reading SQL schema from ${sqlPath}...`);
    const sql = fs.readFileSync(sqlPath, 'utf8');

    console.log('Executing ReviewLens schema migration...');
    await client.query(sql);
    console.log('✓ ReviewLens schema applied successfully!');

    // Verify created tables
    const res = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name;
    `);

    console.log('\nCreated public tables:');
    res.rows.forEach(r => console.log(' -', r.table_name));

    // Ensure default workspace exists
    await client.query(`
      INSERT INTO workspaces (id, name, slug, product_name, product_category)
      VALUES ('ws-default', 'Default Workspace', 'default-workspace', 'Trace Intelligence', 'Product Decision Intelligence')
      ON CONFLICT (id) DO NOTHING;
    `).catch(() => {
      console.log('Default workspace insert note: handled.');
    });

  } catch (err: unknown) {
    const error = err as Error;
    console.error('Migration failed:', error.message);
  } finally {
    await client.end();
  }
}

runMigration();
