const { Pool } = require('pg');
require('dotenv').config();


const pool = new Pool({
  host: process.env.PG_HOST || 'localhost',
  port: parseInt(process.env.PG_PORT || '5432'),
  user: process.env.PG_USER || 'postgres',
  password: process.env.PG_PASS || 'postgres',
  database: process.env.PG_DB || 'csv_import_db',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});


async function testConnection() {
  try {
    const result = await pool.query('SELECT NOW()');
    console.log('Database connected successfully:', result.rows[0].now);
    return true;
  } catch (error) {
    console.error('Database connection error:', error.message);
    throw error;
  }
}

async function insertBatch(batch) {
  if (batch.length === 0) return;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const values = [];
    const placeholders = [];
    let paramIndex = 1;

    for (const user of batch) {
      const rowPlaceholders = [];
      rowPlaceholders.push(`$${paramIndex++}`); 
      rowPlaceholders.push(`$${paramIndex++}`); 
      rowPlaceholders.push(`$${paramIndex++}`); 
      rowPlaceholders.push(`$${paramIndex++}`); 
      placeholders.push(`(${rowPlaceholders.join(', ')})`);

      values.push(
        user.name,
        user.age,
        user.address ? JSON.stringify(user.address) : null,
        user.additional_info ? JSON.stringify(user.additional_info) : null
      );
    }

    const query = `
      INSERT INTO public.users (name, age, address, additional_info)
      VALUES ${placeholders.join(', ')}
    `;

    await client.query(query, values);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function closePool() {
  await pool.end();
}

module.exports = {
  pool,
  testConnection,
  insertBatch,
  closePool
};

