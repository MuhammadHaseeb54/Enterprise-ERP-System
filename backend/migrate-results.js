/**
 * Migration script: drops the stale 'results' table so TypeORM can recreate it
 * with the new normalized schema (examId, studentId, score, grade, percentage).
 * Also removes old examTitle column from exams if it exists.
 * Run: node migrate-results.js
 */
const { Client } = require('pg');
require('dotenv').config({ path: '.env.local' });

async function main() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
  });

  await client.connect();
  console.log('Connected to PostgreSQL');

  try {
    // Drop results table (will be recreated by TypeORM synchronize)
    await client.query('DROP TABLE IF EXISTS "results" CASCADE;');
    console.log('✅ Dropped results table');

    // Drop old examTitle column from exams if it exists (leftover from old schema)
    await client.query(`
      ALTER TABLE "exams" 
      DROP COLUMN IF EXISTS "examTitle";
    `);
    console.log('✅ Cleaned exams table');

    // Drop stale columns from exams if any
    const examColumns = await client.query(`
      SELECT column_name FROM information_schema.columns 
      WHERE table_name = 'exams' AND table_schema = 'public';
    `);
    console.log('Exams columns:', examColumns.rows.map(r => r.column_name).join(', '));

  } catch (err) {
    console.error('Migration error:', err.message);
  } finally {
    await client.end();
    console.log('Done.');
  }
}

main();
